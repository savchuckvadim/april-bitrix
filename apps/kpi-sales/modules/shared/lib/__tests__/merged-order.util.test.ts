import { describe, expect, it } from 'vitest';
import { orderMergedKpis } from '../merged-order.util';

// Объектами, как в отчёте: голый undefined Array.sort сам уводит в конец.
const order = (codes: (string | undefined)[]) =>
    orderMergedKpis(
        codes.map(code => ({ code })),
        item => item.code,
    ).map(item => item.code);

describe('порядок показателей объединённого отчёта', () => {
    it('как в таблице клиента: просрочки, презентации, взято, решение, КП, продажа, поставка', () => {
        expect(
            order([
                'call_in_progress_done',
                'presentation_plan',
                'presentation_done',
                'presentation_done__ct__state',
                'presentation_done__tag__law_forum',
                'ev_offer_act_send',
                'ev_invoice_act_send',
                'ev_contract_act_send',
                'ev_supply_done',
                'ev_success_done',
                'ev_fail_done',
                'taken_to_work',
                'taken_to_work__ct__state',
                'taken_to_work__ct__commerc',
                'sent_to_decision',
                'tasks_overdue',
            ]),
        ).toEqual([
            'tasks_overdue',
            'call_in_progress_done',
            'presentation_plan',
            'presentation_done',
            'presentation_done__ct__state',
            'presentation_done__tag__law_forum',
            'taken_to_work',
            'taken_to_work__ct__state',
            'taken_to_work__ct__commerc',
            'sent_to_decision',
            'ev_offer_act_send',
            'ev_invoice_act_send',
            'ev_contract_act_send',
            'ev_success_done',
            'ev_supply_done',
            'ev_fail_done',
        ]);
    });

    it('подколонки идут за своей базой', () => {
        expect(
            order([
                'ev_success_done',
                'ev_success_done__tag__sale_src_xo',
                'taken_to_work',
            ]),
        ).toEqual([
            'taken_to_work',
            'ev_success_done',
            'ev_success_done__tag__sale_src_xo',
        ]);
    });

    it('незнакомые коды и колонки без кода не теряются и порядка между собой не меняют', () => {
        expect(order(['b', undefined, 'a', 'tasks_overdue'])).toEqual([
            'tasks_overdue',
            'b',
            undefined,
            'a',
        ]);
    });

    it('входной массив не меняется', () => {
        const input = ['ev_success_done', 'tasks_overdue'];
        order(input);
        expect(input).toEqual(['ev_success_done', 'tasks_overdue']);
    });
});
