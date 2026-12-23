import { beforeEach, describe, expect, it, vi } from 'vitest';

/*
 * Helper хранилища задач шлёт пути руками поверх customAxios: состояние —
 * GET с доменом в query, перечитка — POST с доменом и «что перечитать».
 */

const { customAxios } = vi.hoisted(() => ({ customAxios: vi.fn() }));
vi.mock('@workspace/nest-admin-api', () => ({ customAxios }));

import { KpiTaskStoreHelper } from '../api/kpi-task-store-helper';

describe('KpiTaskStoreHelper', () => {
    const helper = new KpiTaskStoreHelper();

    beforeEach(() => {
        customAxios.mockReset();
        customAxios.mockResolvedValue({});
    });

    it('состояние — GET /api/admin/kpi-task-store/status?domain', async () => {
        await helper.status('garantservisvoronezh.bitrix24.ru');

        expect(customAxios).toHaveBeenCalledWith({
            url: '/api/admin/kpi-task-store/status',
            method: 'GET',
            params: { domain: 'garantservisvoronezh.bitrix24.ru' },
        });
    });

    it('перечитать все — POST /api/admin/kpi-task-store/reload { domain, scope: full }', async () => {
        await helper.reload({
            domain: 'garantservisvoronezh.bitrix24.ru',
            scope: 'full',
        });

        expect(customAxios).toHaveBeenCalledWith({
            url: '/api/admin/kpi-task-store/reload',
            method: 'POST',
            data: { domain: 'garantservisvoronezh.bitrix24.ru', scope: 'full' },
        });
    });

    it('перечитать открытые — тот же путь, scope: open', async () => {
        await helper.reload({ domain: 'p.bitrix24.ru', scope: 'open' });

        expect(customAxios).toHaveBeenCalledWith(
            expect.objectContaining({
                url: '/api/admin/kpi-task-store/reload',
                data: { domain: 'p.bitrix24.ru', scope: 'open' },
            }),
        );
    });
});
