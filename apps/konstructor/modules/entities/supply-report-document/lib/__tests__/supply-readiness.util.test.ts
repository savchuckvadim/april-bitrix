import { describe, expect, it } from 'vitest';
import { SUPPLY_REPORT_DEAL_FIELDS, dealFieldsProgress } from '../../../contract-document';
import type { SupplyFormItem } from '../../model/dto';
import type { SupplyContact } from '../../model/types';
import {
    buildSupplyReadiness,
    contactsProgress,
    contactsWord,
    supplyFormProgress,
    supplyReadinessEqual,
    type SupplyReadinessInput,
} from '../supply-readiness.util';

const item = (code: string, over: Partial<SupplyFormItem> = {}): SupplyFormItem =>
    ({
        type: 'string',
        name: code,
        value: '',
        isRequired: false,
        code,
        group: 'supply',
        isActive: true,
        isDisable: false,
        order: 0,
        includes: [],
        supplies: [],
        contractType: [],
        ...over,
    }) as SupplyFormItem;

const contact = (id: string, phones: string[]): SupplyContact => ({
    ID: id,
    NAME: id,
    LAST_NAME: '',
    POST: '',
    COMMENTS: '',
    PHONE: phones,
});

const READY: SupplyReadinessInput = {
    deal: { filled: 9, total: 9 },
    requisites: { filled: 6, total: 6 },
    supply: { filled: 2, total: 2 },
    contacts: { total: 2, withoutPhone: 0 },
};

const rowsById = (input: SupplyReadinessInput) =>
    Object.fromEntries(buildSupplyReadiness(input).map(row => [row.id, row]));

describe('заполненность блоков отчёта о поставке', () => {
    it('сделка и поставка: считаются только обязательные поля', () => {
        const required = SUPPLY_REPORT_DEAL_FIELDS.filter(field => field.required);
        expect(required.length).toBeGreaterThan(0);
        expect(dealFieldsProgress({}, SUPPLY_REPORT_DEAL_FIELDS)).toEqual({ filled: 0, total: required.length });

        const values = Object.fromEntries(required.slice(0, 2).map(field => [field.code, '2026-12-01']));
        expect(dealFieldsProgress(values, SUPPLY_REPORT_DEAL_FIELDS)).toEqual({
            filled: 2,
            total: required.length,
        });
    });

    it('сделка и поставка: пробелы вместо значения не считаются заполненными', () => {
        const first = SUPPLY_REPORT_DEAL_FIELDS.find(field => field.required)!;
        expect(dealFieldsProgress({ [first.code]: '   ' }, [first])).toEqual({ filled: 0, total: 1 });
    });

    it('форма «Поставка»: обязательные видимые поля, заполненность по значению и файлу', () => {
        const visible = [
            item('sale_date', { isRequired: true, value: '2026-12-01' }),
            item('situation_comments', { isRequired: true }),
            item('current_contract', { type: 'file', isRequired: true }),
            item('contract_number', { isRequired: false }),
        ];
        expect(supplyFormProgress(visible, {})).toEqual({ filled: 1, total: 3 });
        expect(supplyFormProgress(visible, { current_contract: { filename: 'д.pdf', base64: 'x' } })).toEqual({
            filled: 2,
            total: 3,
        });
    });

    it('форма «Поставка» без обязательных полей: 0 из 0', () => {
        expect(supplyFormProgress([item('contract_number')], {})).toEqual({ filled: 0, total: 0 });
    });

    it('контакты: число и сколько без телефона, пустой телефон не считается', () => {
        expect(
            contactsProgress([contact('1', ['+7 900']), contact('2', []), contact('3', ['  '])]),
        ).toEqual({ total: 3, withoutPhone: 2 });
        expect(contactsProgress([])).toEqual({ total: 0, withoutPhone: 0 });
    });
});

describe('чек-лист готовности отчёта', () => {
    it('всё заполнено: «заполнено M из M» с готовностью у каждой строки, порядок как на экране', () => {
        const rows = buildSupplyReadiness(READY);
        expect(rows.map(row => row.id)).toEqual(['deal', 'requisites', 'contacts', 'supply']);
        expect(rows.every(row => row.isDone)).toBe(true);
        expect(rowsById(READY).deal).toMatchObject({ label: 'Сделка и поставка', text: 'заполнено 9 из 9' });
        expect(rowsById(READY).supply).toMatchObject({ label: 'Поставка', text: 'заполнено 2 из 2' });
    });

    it('часть полей пуста: строка не готова, N из M в тексте', () => {
        const rows = rowsById({ ...READY, deal: { filled: 3, total: 9 } });
        expect(rows.deal).toMatchObject({ isDone: false, text: 'заполнено 3 из 9' });
        expect(rows.requisites?.isDone).toBe(true);
    });

    it('реквизит не выбран: строка без счёта и неготовая', () => {
        expect(rowsById({ ...READY, requisites: null }).requisites).toEqual({
            id: 'requisites',
            label: 'Реквизиты',
            isDone: false,
            text: 'не выбраны',
        });
    });

    it('блок без обязательных полей строки не получает', () => {
        const ids = buildSupplyReadiness({ ...READY, supply: { filled: 0, total: 0 } }).map(row => row.id);
        expect(ids).toEqual(['deal', 'requisites', 'contacts']);
    });

    it('контакты: нет контактов, есть без телефона, всё в порядке', () => {
        expect(rowsById({ ...READY, contacts: { total: 0, withoutPhone: 0 } }).contacts).toMatchObject({
            isDone: false,
            text: 'контактов нет',
        });
        expect(rowsById({ ...READY, contacts: { total: 3, withoutPhone: 1 } }).contacts).toMatchObject({
            isDone: false,
            text: '3 контакта, без телефона: 1',
        });
        expect(rowsById({ ...READY, contacts: { total: 1, withoutPhone: 0 } }).contacts).toMatchObject({
            isDone: true,
            text: '1 контакт',
        });
    });

    it('склонение числа контактов', () => {
        expect([1, 2, 5, 11, 12, 21, 22, 25].map(contactsWord)).toEqual([
            '1 контакт',
            '2 контакта',
            '5 контактов',
            '11 контактов',
            '12 контактов',
            '21 контакт',
            '22 контакта',
            '25 контактов',
        ]);
    });

    it('сравнение чек-листов: одинаковые строки равны, любое изменение заметно', () => {
        const base = buildSupplyReadiness(READY);
        expect(supplyReadinessEqual(base, buildSupplyReadiness(READY))).toBe(true);
        expect(supplyReadinessEqual(base, buildSupplyReadiness({ ...READY, deal: { filled: 8, total: 9 } }))).toBe(
            false,
        );
        expect(supplyReadinessEqual(base, base.slice(1))).toBe(false);
    });
});
