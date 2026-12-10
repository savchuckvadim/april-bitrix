import { describe, expect, it } from 'vitest';
import {
    DUE_KPI_CODES,
    MERGED_EXCLUDED_KPI_CODES,
    TASKS_OVERDUE_KPI_CODE,
    isMergedKpiCode,
} from '../merged-actions.util';

/*
 * Состав объединённого отчёта решается по коду показателя: сводные «План» и
 * «Результативные», все «К исполнению» и звонковые действия не входят
 * (звонки — из статистики звонков). Название не участвует: портал может
 * переименовать показатель как угодно.
 */

describe('isMergedKpiCode', () => {
    it.each([
        'result_communication_plan',
        'result_communication_done',
    ])('сводная «%s» не входит', code => {
        expect(isMergedKpiCode(code)).toBe(false);
    });

    it.each([
        'result_communication_due',
        'call_due',
        'site_due',
        'presentation_due',
    ])('«К исполнению» %s не входит', code => {
        expect(isMergedKpiCode(code)).toBe(false);
    });

    it.each([
        'call_plan',
        'call_done',
        'call_expired',
        'call_pound',
        'call_act_noresult_fail',
        'call_in_progress_plan',
        'call_in_progress_done',
    ])('звонковое действие %s не входит — звонки из статистики', code => {
        expect(isMergedKpiCode(code)).toBe(false);
    });

    it.each([
        'site_plan',
        'site_done',
        'presentation_plan',
        'presentation_done',
        'presentation_uniq_done',
        'presentation_contact_uniq_done',
        'ev_offer_act_send',
        'ev_invoice_act_send',
        'ev_contract_act_send',
        // Поставка — документ, а не звонок: входит.
        'ev_supply_done',
        'ev_success_done',
        'ev_fail_done',
    ])('%s входит', code => {
        expect(isMergedKpiCode(code)).toBe(true);
    });

    it('неизвестный код входит: новая колонка не пропадает молча', () => {
        expect(isMergedKpiCode('something_new')).toBe(true);
    });

    it('«Просрочено (задачи)» — обычный показатель: входит', () => {
        expect(isMergedKpiCode(TASKS_OVERDUE_KPI_CODE)).toBe(true);
    });

    it.each([
        'presentation_done__tag__law_forum',
        'call_done__tag__taken_to_work',
        'call_done__ct__state',
        'call_done__tag__taken_to_work__ct__commerc',
        'ev_offer_act_send__ct__other',
    ])('подколонка %s не входит — детализация своей базы', code => {
        expect(isMergedKpiCode(code)).toBe(false);
    });

    it('список исключённых без повторов и совпадает с проверкой', () => {
        expect(new Set(MERGED_EXCLUDED_KPI_CODES).size).toBe(MERGED_EXCLUDED_KPI_CODES.length);
        MERGED_EXCLUDED_KPI_CODES.forEach(code => expect(isMergedKpiCode(code)).toBe(false));
    });
});

describe('DUE_KPI_CODES — коды «К исполнению»', () => {
    it('сводный и три группы: звонок, заявка с сайта, презентация', () => {
        expect([...DUE_KPI_CODES]).toEqual([
            'result_communication_due',
            'call_due',
            'site_due',
            'presentation_due',
        ]);
    });

    it('все они исключены из объединённого отчёта — список один', () => {
        DUE_KPI_CODES.forEach(code => {
            expect(MERGED_EXCLUDED_KPI_CODES).toContain(code);
            expect(isMergedKpiCode(code)).toBe(false);
        });
    });
});
