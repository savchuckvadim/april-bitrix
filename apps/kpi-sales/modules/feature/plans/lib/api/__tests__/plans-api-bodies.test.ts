import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlanTargetSaveItem } from '../../../model';
import { PLANS_BY_DAY_URL } from '../../plans-by-day.consts';
import { PlansByDayHelper } from '../plans-by-day-helper';
import { PlansHelper } from '../plans-helper';

/*
 * Тела запросов планов: старые ручки сохранения несут requesterUserId
 * (сервер проверяет право и пишет автора), «Записать планы в поля сейчас»
 * — своя ручка с порталом и пользователем сессии.
 */

const { requests } = vi.hoisted(() => ({
    requests: [] as { route: string; body: unknown }[],
}));

vi.mock('@workspace/nest-kpi-report-sales-api', () => ({
    customAxios: (config: { url: string; data: unknown }) => {
        requests.push({ route: config.url, body: config.data });
        return Promise.resolve({ queued: true });
    },
    getSalesPlans: () => ({
        plansSaveConfig: (body: { config: unknown }) => {
            requests.push({ route: 'config/save', body });
            return Promise.resolve({ config: body.config });
        },
        plansSaveTargets: (body: unknown) => {
            requests.push({ route: 'targets/save', body });
            return Promise.resolve({ updatedUsers: 1 });
        },
    }),
}));

const DOMAIN = 'april-garant.bitrix24.ru';

beforeEach(() => {
    requests.length = 0;
});

describe('PlansHelper — старые ручки сохранения', () => {
    it('config/save и targets/save — с requesterUserId строкой', async () => {
        const helper = new PlansHelper();
        const config = { version: 1, indicators: [] };
        const targets: PlanTargetSaveItem[] = [
            { userId: 25, code: 'calls_done', value: 10 },
        ];
        await helper.saveConfig(DOMAIN, '7', config);
        await helper.saveTargets(DOMAIN, '7', targets);
        expect(requests).toEqual([
            {
                route: 'config/save',
                body: { domain: DOMAIN, requesterUserId: '7', config },
            },
            {
                route: 'targets/save',
                body: { domain: DOMAIN, requesterUserId: '7', targets },
            },
        ]);
    });

    it('пустые цели — запроса нет', async () => {
        await new PlansHelper().saveTargets(DOMAIN, '7', []);
        expect(requests).toEqual([]);
    });
});

describe('PlansByDayHelper.addNorm — кому', () => {
    const scope = { domain: DOMAIN, requesterUserId: '7' };
    const norm = {
        code: 'calls_done',
        value: 10,
        periodUnit: 'month' as const,
        validFrom: '2026-12-17',
    };

    it('несколько сотрудников — userIds в теле, без userId', async () => {
        await new PlansByDayHelper().addNorm(scope, {
            ...norm,
            userIds: [25, 31, 40],
        });
        expect(requests).toEqual([
            {
                route: PLANS_BY_DAY_URL.normsAdd,
                body: { ...scope, ...norm, userIds: [25, 31, 40] },
            },
        ]);
    });

    it('один — userId; «все» — ни того ни другого', async () => {
        const helper = new PlansByDayHelper();
        await helper.addNorm(scope, { ...norm, userId: 25 });
        await helper.addNorm(scope, norm);
        expect(requests.map(item => item.body)).toEqual([
            { ...scope, ...norm, userId: 25 },
            { ...scope, ...norm },
        ]);
        expect(PLANS_BY_DAY_URL.normsAdd).toBe(
            '/api/kpi-report/plans/norms/add',
        );
    });
});

describe('PlansByDayHelper.runMirror', () => {
    it('ручка зеркала: портал и пользователь сессии, ответ { queued }', async () => {
        const scope = { domain: DOMAIN, requesterUserId: '7' };
        await expect(new PlansByDayHelper().runMirror(scope)).resolves.toEqual({
            queued: true,
        });
        expect(requests).toEqual([
            { route: PLANS_BY_DAY_URL.mirrorRun, body: scope },
        ]);
        expect(PLANS_BY_DAY_URL.mirrorRun).toBe(
            '/api/kpi-report/plans/mirror/run',
        );
    });
});
