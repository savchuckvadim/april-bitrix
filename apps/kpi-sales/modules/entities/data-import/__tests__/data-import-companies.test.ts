import { describe, expect, it } from 'vitest';
import {
    amountText,
    cellText,
    contactName,
    innText,
    joinedText,
    phonesText,
} from '../lib/data-import-companies';
import {
    competitorBrandTitles,
    competitorLabel,
    competitorSummaryLines,
} from '../lib/data-import-competitors';
import { rowsWord } from '../lib/data-import-preview.texts';
import type { DataImportPreview, DataImportPreviewCompany } from '../model/types';

const company = (patch: Partial<DataImportPreviewCompany> = {}): DataImportPreviewCompany => ({
    groupKey: 'inn:7700000009',
    rowNumbers: [2],
    title: 'ООО «Ромашка»',
    inn: '7700000009',
    requisiteType: 'ORGANIZATION',
    canCreateRequisite: true,
    ipPerson: null,
    region: null,
    legalAddress: null,
    source: null,
    segment: null,
    listName: null,
    amount: null,
    currency: 'RUB',
    competitors: [],
    comment: null,
    phones: [],
    emails: [],
    contacts: [],
    ...patch,
});

const summary: DataImportPreview['competitors'] = {
    recognizedRows: 3,
    unrecognizedRows: 1,
    recognized: [
        { brand: 'kons_plus', brandTitle: 'Консультант+', kit: 'Проф', count: 2 },
        { brand: 'action', brandTitle: 'Актион', kit: null, count: 1 },
    ],
    unrecognized: [{ raw: 'Непонятная система', count: 1 }],
};

describe('ячейки таблицы компаний', () => {
    it('пустое — «—», несколько значений — через запятую', () => {
        expect(cellText(null)).toBe('—');
        expect(cellText('  ')).toBe('—');
        expect(joinedText([])).toBe('—');
        expect(joinedText(['a@example.ru', 'b@example.ru'])).toBe('a@example.ru, b@example.ru');
        expect(phonesText([{ value: '+79000000003' }])).toBe('+79000000003');
    });

    it('ИНН и реквизит: тип реквизита; реквизит не создадим — так и пишем', () => {
        expect(innText(company())).toBe('7700000009 · Организация');
        expect(innText(company({ requisiteType: 'IP', inn: '616100000015' }))).toBe('616100000015 · ИП');
        expect(innText(company({ canCreateRequisite: false }))).toBe('7700000009 · без реквизита');
        expect(innText(company({ inn: null }))).toBe('—');
    });

    it('сумма с валютой знаком', () => {
        expect(amountText(company({ amount: 12500.5 }))).toBe(`${(12500.5).toLocaleString('ru-RU')} ₽`);
        expect(amountText(company({ amount: 100, currency: 'USD' }))).toBe('100 $');
        expect(amountText(company())).toBe('—');
    });

    it('сумма контакта — так же; полей в старой загрузке нет — «—»', () => {
        expect(amountText({ amount: 100, currency: 'EUR' })).toBe('100 €');
        expect(amountText({ amount: 100 })).toBe('100 ₽');
        expect(amountText({ amount: null })).toBe('—');
        expect(amountText({})).toBe('—');
    });

    it('контакт без ФИО — как его назовёт запись', () => {
        expect(
            contactName({
                rowNumbers: [3],
                lastName: 'Главный бухгалтер',
                name: '—',
                secondName: null,
                position: 'Главный бухгалтер',
                phones: [],
                emails: [],
            }),
        ).toBe('Главный бухгалтер —');
    });
});

describe('конкуренты', () => {
    it('сводка: «Консультант+ — комплект «Проф» — 2 строки», нераспознанное — в «Другое»', () => {
        expect(competitorSummaryLines(summary).map(line => line.text)).toEqual([
            'Консультант+ — комплект «Проф» — 2 строки',
            'Актион — 1 строка',
            '«Непонятная система» — не распознали — запишем как «Другое» — 1 строка',
        ]);
        expect(competitorSummaryLines(summary)[2]?.unrecognized).toBe(true);
    });

    it('у компании: бренд по коду из сводки и комплект; нераспознанный — «Другое»', () => {
        const titles = competitorBrandTitles(summary);
        expect(
            competitorLabel(titles, { raw: 'Конс Проф', brand: 'kons_plus', kit: 'Проф', recognized: true }),
        ).toBe('Консультант+ / Проф');
        expect(competitorLabel(titles, { raw: 'Что-то', brand: 'other', kit: null, recognized: false })).toBe(
            'Другое',
        );
        // Кода нет в сводке — исходный текст, а не код.
        expect(competitorLabel(titles, { raw: 'Кодекс', brand: 'kodex', kit: null, recognized: true })).toBe(
            'Кодекс',
        );
    });

    it('«строка / строки / строк»', () => {
        expect([1, 2, 5, 11, 21, 22, 25, 112].map(rowsWord)).toEqual([
            'строка',
            'строки',
            'строк',
            'строк',
            'строка',
            'строки',
            'строк',
            'строк',
        ]);
    });
});
