import { afterEach, describe, expect, it, vi } from 'vitest';
import { EntitiesApi, getOpenedEntities } from '../opened-entities';

const COMPANY = { ID: '12', TITLE: 'ООО «Ромашка»' };

const createApi = ({
    company = COMPANY,
    deal = null,
    task = null,
}: {
    company?: object | null;
    deal?: object | null;
    task?: object | null;
} = {}) => {
    const api = {
        company: { get: vi.fn().mockResolvedValue(company) },
        deal: { get: vi.fn().mockResolvedValue(deal) },
        task: { get: vi.fn().mockResolvedValue({ result: { task } }) },
    };
    return { api, entitiesApi: api as unknown as EntitiesApi };
};

afterEach(() => vi.restoreAllMocks());

describe('getOpenedEntities: клиент по месту открытия', () => {
    it('из компании: сделки и задачи нет, место сохраняется', async () => {
        const { api, entitiesApi } = createApi();
        const result = await getOpenedEntities(entitiesApi, {
            placement: 'CRM_COMPANY_DETAIL_TAB',
            options: { ID: '12' },
        });

        expect(api.company.get).toHaveBeenCalledWith(12);
        expect(result).toEqual({
            placement: {
                placement: 'CRM_COMPANY_DETAIL_TAB',
                options: { ID: '12' },
            },
            company: COMPANY,
            deal: null,
            task: null,
        });
    });

    it('из сделки: компания из сделки, в отчёт уходит место компании', async () => {
        const deal = { ID: '7', COMPANY_ID: '12' };
        const { entitiesApi } = createApi({ deal });
        const result = await getOpenedEntities(entitiesApi, {
            placement: 'CRM_DEAL_DETAIL_TAB',
            options: { ID: '7' },
        });

        expect(result).toEqual({
            placement: { placement: 'COMPANY', options: { ID: '12' } },
            company: COMPANY,
            deal,
            task: null,
        });
    });

    it('из задачи: компания из привязок задачи, задача остаётся', async () => {
        const task = { id: '31', ufCrmTask: ['C_5', 'CO_12'] };
        const { api, entitiesApi } = createApi({ task });
        const result = await getOpenedEntities(entitiesApi, {
            placement: 'TASK_VIEW_TAB',
            options: { taskId: '31' },
        });

        expect(api.task.get).toHaveBeenCalledWith(
            '31',
            expect.arrayContaining(['UF_CRM_TASK', 'DESCRIPTION']),
        );
        expect(result?.placement).toEqual({
            placement: 'COMPANY',
            options: { ID: 12 },
        });
        expect(result?.task).toEqual(task);
    });

    it('компании в Битриксе нет', async () => {
        const { entitiesApi } = createApi({ company: null });
        await expect(
            getOpenedEntities(entitiesApi, {
                placement: 'CRM_COMPANY_DETAIL_TAB',
                options: { ID: '12' },
            }),
        ).resolves.toBeNull();
    });

    it('сделка без компании', async () => {
        const { api, entitiesApi } = createApi({
            deal: { ID: '7', COMPANY_ID: '0' },
        });
        await expect(
            getOpenedEntities(entitiesApi, {
                placement: 'CRM_DEAL_DETAIL_TAB',
                options: { ID: '7' },
            }),
        ).resolves.toBeNull();
        expect(api.company.get).not.toHaveBeenCalled();
    });

    it('Битрикс ответил ошибкой: приложение не падает', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const { api, entitiesApi } = createApi();
        api.company.get.mockRejectedValue(new Error('Not found'));
        await expect(
            getOpenedEntities(entitiesApi, {
                placement: 'CRM_COMPANY_DETAIL_TAB',
                options: { ID: '12' },
            }),
        ).resolves.toBeNull();
    });
});
