import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import {
    selectIsClientTypeMissing,
    selectIsClientTypeRequired,
} from './client-type-selectors';

const UF = 'UF_CRM_OP_CLIENT_TYPE';

const FIELD = {
    code: 'op_client_type',
    bitrixId: 'OP_CLIENT_TYPE',
    items: [{ code: 'commerc', bitrixId: 5697, name: 'Коммерческие' }],
};

const stateOf = (over: {
    required?: boolean;
    company?: Record<string, unknown> | null;
    menuType?: string;
    withField?: boolean;
}): RootState =>
    ({
        app: {
            config: { requireClientType: over.required ?? true },
            bitrix: {
                deal: null,
                company:
                    over.company === undefined
                        ? { ID: '5', [UF]: '' }
                        : over.company,
            },
        },
        eventItemMenu: { type: over.menuType ?? 'result' },
        clientType: { saved: null },
        portal: {
            portal: {
                company: {
                    bitrixfields: over.withField === false ? [] : [FIELD],
                },
                bitrixDeal: { bitrixfields: [] },
            },
        },
    }) as unknown as RootState;

/*
 * Пометка «обязательно» у поля в форме отчёта и проверка отправки читают
 * одно правило: иначе поле показывало бы одно, а отправка требовала другое.
 */
describe('обязательный тип клиента — пометка поля', () => {
    it('настройка портала включена, у компании типа нет — обязателен и не выбран', () => {
        const state = stateOf({});
        expect(selectIsClientTypeRequired(state)).toBe(true);
        expect(selectIsClientTypeMissing(state)).toBe(true);
    });

    it('тип у компании уже стоит — обязателен, но заполнен', () => {
        const state = stateOf({ company: { ID: '5', [UF]: '5697' } });
        expect(selectIsClientTypeRequired(state)).toBe(true);
        expect(selectIsClientTypeMissing(state)).toBe(false);
    });

    it.each([
        ['настройка выключена', { required: false }],
        ['компании нет', { company: null }],
        ['недозвон', { menuType: 'noresult' }],
        ['поля нет на портале', { withField: false }],
    ])('%s — не обязателен', (_title, over) => {
        const state = stateOf(over);
        expect(selectIsClientTypeRequired(state)).toBe(false);
        expect(selectIsClientTypeMissing(state)).toBe(false);
    });
});
