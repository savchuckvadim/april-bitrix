import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportRequest } from '../../../report/model/types/report/report-request.type';

const getStatistics = vi.hoisted(() => vi.fn());
vi.mock('../api/calling-statistics-helper', () => ({
    CallingStatisticsHelper: class {
        getStatistics = getStatistics;
    },
}));

import { fetchCallingStatistics } from '../helper';

const request = {
    domain: 'client.bitrix24.ru',
    filters: {
        dateFrom: '01.12.2026',
        dateTo: '30.12.2026',
        userIds: ['1'],
        departament: [{ ID: 1, NAME: 'Иван' }],
        userFieldId: '',
        dateFieldId: '',
        actionFieldId: '',
        currentActions: {},
    },
} as unknown as ReportRequest;

describe('fetchCallingStatistics', () => {
    beforeEach(() => {
        getStatistics.mockReset();
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('шлёт в очередь только портал, отдел и период в прежнем формате дат', async () => {
        getStatistics.mockResolvedValue({ status: 'ready', data: [] });

        await expect(fetchCallingStatistics(request)).resolves.toEqual([]);
        expect(getStatistics).toHaveBeenCalledWith({
            domain: 'client.bitrix24.ru',
            filters: {
                departament: [{ ID: 1, NAME: 'Иван' }],
                dateFrom: '01.12.2026',
                dateTo: '30.12.2026',
            },
            mode: 'queue',
        });
    });

    it('сбой запроса не роняет отчёт: вместо звонков null', async () => {
        getStatistics.mockRejectedValue(new Error('Network Error'));

        await expect(fetchCallingStatistics(request)).resolves.toBeNull();
    });
});
