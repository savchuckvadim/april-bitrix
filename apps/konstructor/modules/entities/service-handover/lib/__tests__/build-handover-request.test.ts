import { describe, expect, it } from 'vitest';
import { rootStateWith } from '../../../document-payload/lib/__fixtures__/root-state';
import { oneGarantGeneral } from '../../../offer-document/lib/__fixtures__/variants-state';
import { supplyReportActions, supplyReportReducer } from '../../../supply-report-document';
import type { HandoverInput } from '../../model/types';
import { buildHandoverRequest } from '../build-handover-request.util';

const input = (over: Partial<HandoverInput> = {}): HandoverInput => ({
    reportFile: 'https://api/report',
    operationId: 'op-1',
    registrationList: ' 61-000-002 ',
    armIds: ['7001', '7002'],
    managerId: 77,
    mode: 'create',
    knownServiceDealId: null,
    ...over,
});

const state = () => rootStateWith(oneGarantGeneral());

describe('запрос передачи в отдел сервиса', () => {
    it('содержание заявки и ответы менеджера из окна', () => {
        const request = buildHandoverRequest(state(), input());

        expect(request).toMatchObject({
            domain: 'gsr.bitrix24.ru',
            dealId: 129487,
            flow: 'supply',
            salesFlow: true,
            file: 'https://api/report',
            clientArmId: '61-000-002',
            complectArmIds: ['7001', '7002'],
            managerOsId: 77,
            operationId: 'op-1',
            mode: 'create',
            knownServiceDealId: null,
        });
        expect(request).not.toHaveProperty('targetDealId');
    });

    it('обновление: номер сервисной сделки едет в запросе', () => {
        expect(buildHandoverRequest(state(), input({ mode: 'update', knownServiceDealId: 300 }))).toMatchObject({
            mode: 'update',
            targetDealId: 300,
        });
    });

    it('новая сделка при найденной: бэк узнаёт, что менеджер её видел, и обновлять её не просим', () => {
        const request = buildHandoverRequest(state(), input({ knownServiceDealId: 300 }));

        expect(request).toMatchObject({ mode: 'create', knownServiceDealId: 300 });
        expect(request).not.toHaveProperty('targetDealId');
    });

    it('приложенный договор уходит содержимым', () => {
        const base = state();
        const withFile = {
            ...base,
            supplyReport: supplyReportReducer(
                base.supplyReport,
                supplyReportActions.setFile({
                    code: 'current_contract',
                    file: { filename: 'Договор.pdf', base64: 'RA==' },
                }),
            ),
        };

        expect(buildHandoverRequest(withFile, input())?.files).toEqual([
            { code: 'current_contract', filename: 'Договор.pdf', base64: 'RA==' },
        ]);
    });

    it('главной строки нет: передавать нечего', () => {
        const empty = state();
        expect(buildHandoverRequest({ ...empty, rowSet: { ...empty.rowSet, general: { ...empty.rowSet.general, rows: [] } } }, input())).toBeNull();
    });
});
