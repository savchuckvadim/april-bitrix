import { describe, expect, it } from 'vitest';
import {
    composeSystemValue,
    extractPaidInput,
} from './check-presentation.system';

/**
 * Поле «С какой системой работает»: в форме — ввод «Сколько платят», в CRM —
 * собранная строка с конкурентами и сроками; повтор ничего не дублирует.
 */
const FULL = {
    concurents: ['Консультант', 'Техэксперт'],
    paidTill: '31.12.2026',
    contractTill: '07.01.2027',
    paid: '15 000 в месяц',
};

describe('composeSystemValue', () => {
    it('все части — через « · », конкуренты через запятую', () => {
        expect(composeSystemValue(FULL)).toBe(
            'Консультант, Техэксперт · оплачено до 31.12.2026 · договор до 07.01.2027 · платят: 15 000 в месяц',
        );
    });

    it('пустые части пропускаются', () => {
        expect(
            composeSystemValue({
                concurents: [],
                paidTill: '',
                contractTill: '07.01.2027',
                paid: '  ',
            }),
        ).toBe('договор до 07.01.2027');
        expect(
            composeSystemValue({
                concurents: [],
                paidTill: '',
                contractTill: '',
                paid: '10 000',
            }),
        ).toBe('платят: 10 000');
    });

    it('ничего нет — пустая строка', () => {
        expect(
            composeSystemValue({
                concurents: [],
                paidTill: '',
                contractTill: '',
                paid: '',
            }),
        ).toBe('');
    });
});

describe('extractPaidInput', () => {
    it('из собранной строки — только ввод «платят»', () => {
        expect(extractPaidInput(composeSystemValue(FULL))).toBe(
            '15 000 в месяц',
        );
    });

    it('сборка из разобранного не дублирует части', () => {
        const once = composeSystemValue(FULL);
        const twice = composeSystemValue({
            ...FULL,
            paid: extractPaidInput(once, FULL.concurents),
        });
        expect(twice).toBe(once);
    });

    it('собранная без «платят» — ввод пуст', () => {
        expect(extractPaidInput('Консультант · оплачено до 31.12.2026')).toBe(
            '',
        );
        expect(extractPaidInput('Консультант', ['Консультант'])).toBe('');
    });

    it('«платят» с разделителем внутри ввода — хвост целиком', () => {
        expect(extractPaidInput('Кодекс · платят: 10 000 · раз в год')).toBe(
            '10 000 · раз в год',
        );
    });

    it('прежний свободный текст — как есть', () => {
        expect(extractPaidInput('Работают с Консультантом, 12 тыс.')).toBe(
            'Работают с Консультантом, 12 тыс.',
        );
        expect(extractPaidInput(undefined)).toBe('');
    });
});
