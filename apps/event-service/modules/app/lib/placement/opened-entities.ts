import type { BitrixService } from '@workspace/bitrix';
import type { BXCompany, BXDeal, BXTask, Placement } from '@workspace/bx';
import {
    BitrixId,
    getCompanyIdFromTask,
    getPlacementTarget,
    OpenedPlacement,
} from './placement-target';

/** Клиент, с которым открыли приложение. */
export interface OpenedEntities {
    /** Уходит в отчёт: всегда указывает на компанию, откуда бы ни открыли. */
    placement: Placement;
    company: BXCompany;
    /** Заполнена, только если открыли из сделки. */
    deal: BXDeal | null;
    /** Заполнена, только если открыли из задачи. */
    task: BXTask | null;
}

export interface EntitiesApi {
    company: Pick<BitrixService['company'], 'get'>;
    deal: Pick<BitrixService['deal'], 'get'>;
    task: Pick<BitrixService['task'], 'get'>;
}

const TASK_SELECT = [
    'ID',
    'UF_CRM_TASK',
    'TITLE',
    'DATE_START',
    'CREATED_DATE',
    'CHANGED_DATE',
    'CLOSED_DATE',
    'DESCRIPTION',
    'DEADLINE',
    'PRIORITY',
    'MARK',
    'GROUP_ID',
    'CREATED_BY',
    'STATUS_CHANGED_BY',
    'REAL_STATUS',
    'STATUS',
    'STAGE_ID',
    'RESPONSIBLE_ID',
];

const toCompanyPlacement = (
    companyId: BitrixId,
    placement = 'COMPANY',
): Placement =>
    ({ placement, options: { ID: companyId } }) as unknown as Placement;

const getCompany = async (
    api: EntitiesApi,
    companyId: BitrixId,
): Promise<BXCompany | null> =>
    (await api.company.get(Number(companyId))) as unknown as BXCompany | null;

const openFromDeal = async (
    api: EntitiesApi,
    dealId: BitrixId,
): Promise<OpenedEntities | null> => {
    const deal = await api.deal.get(Number(dealId));
    if (!Number(deal?.COMPANY_ID)) return null;

    const company = await getCompany(api, deal.COMPANY_ID);
    return (
        company && {
            placement: toCompanyPlacement(company.ID),
            company,
            deal: deal as unknown as BXDeal,
            task: null,
        }
    );
};

const openFromTask = async (
    api: EntitiesApi,
    taskId: BitrixId,
): Promise<OpenedEntities | null> => {
    const response = await api.task.get(taskId, TASK_SELECT);
    const task = response?.result?.task as unknown as BXTask | undefined;
    const companyId = getCompanyIdFromTask(task?.ufCrmTask);
    if (!companyId) return null;

    const company = await getCompany(api, companyId);
    return (
        company && {
            placement: toCompanyPlacement(companyId),
            company,
            deal: null,
            task,
        }
    );
};

/** `null` — компания не нашлась: открыли не оттуда или её нет в Битриксе. */
export const getOpenedEntities = async (
    api: EntitiesApi,
    opened: OpenedPlacement | null,
): Promise<OpenedEntities | null> => {
    const target = getPlacementTarget(opened);
    if (!target) return null;

    try {
        if (target.kind === 'deal') {
            return await openFromDeal(api, target.dealId);
        }
        if (target.kind === 'task') {
            return await openFromTask(api, target.taskId);
        }
        const company = await getCompany(api, target.companyId);
        return (
            company && {
                placement: toCompanyPlacement(
                    target.companyId,
                    target.placement,
                ),
                company,
                deal: null,
                task: null,
            }
        );
    } catch (error) {
        console.error('Компания не загрузилась из Битрикса', error);
        return null;
    }
};
