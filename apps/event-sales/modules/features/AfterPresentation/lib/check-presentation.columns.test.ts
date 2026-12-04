import { describe, expect, it } from 'vitest';
import { checkPresentationData } from '../data/check-presentation';
import { PRESENTATION_REPORT_TEXT } from '../data/presentation-report.texts';
import type { CheckPresentationItem } from '../type/check-presentation-type';
import { splitReportColumns } from './check-presentation.columns';

/**
 * Раскладка формы отчёта (04.12.2026): на широкой колонке — две
 * независимые колонки (места шаблона 1, 3, 5, 7 слева, 2, 4, 6, 8 справа,
 * плановая дата — слева сразу после «Должности собеседника»), на узкой —
 * одна в порядке шаблона с датой после первого пункта.
 */
const DATE = PRESENTATION_REPORT_TEXT.saleDateTitle;

const titlesOf = (items: readonly CheckPresentationItem[]) =>
    splitReportColumns(items).map(column =>
        column.entries.map(entry => entry.item.title),
    );

const narrowTitlesOf = (items: readonly CheckPresentationItem[]) =>
    splitReportColumns(items)
        .flatMap(column => column.entries)
        .sort((a, b) => a.narrowOrder - b.narrowOrder)
        .map(entry => entry.item.title);

const without = (...codes: string[]) =>
    checkPresentationData.filter(item => !codes.includes(item.code));

describe('колонки формы отчёта', () => {
    it('слева — нечётные места шаблона и дата после первого, справа — чётные', () => {
        expect(titlesOf(checkPresentationData)).toEqual([
            [
                'ДОЛЖНОСТЬ СОБЕСЕДНИКА',
                DATE,
                'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ',
                'РЕАКЦИЯ НА ЦЕНУ',
                'О ЧЁМ ДОГОВОРИЛИСЬ',
            ],
            [
                'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ',
                'КОМПЛЕКТ И ЦЕНА',
                'КТО И КАК ПРИНИМАЕТ РЕШЕНИЕ',
                'ПЛАНЫ ПО КОМПАНИИ',
            ],
        ]);
    });

    it('узкая раскладка — порядок шаблона, дата сразу после первого пункта', () => {
        expect(narrowTitlesOf(checkPresentationData)).toEqual([
            'ДОЛЖНОСТЬ СОБЕСЕДНИКА',
            DATE,
            'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ',
            'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ',
            'КОМПЛЕКТ И ЦЕНА',
            'РЕАКЦИЯ НА ЦЕНУ',
            'КТО И КАК ПРИНИМАЕТ РЕШЕНИЕ',
            'О ЧЁМ ДОГОВОРИЛИСЬ',
            'ПЛАНЫ ПО КОМПАНИИ',
        ]);
    });

    it('порядок не зависит от порядка прихода пунктов', () => {
        expect(titlesOf([...checkPresentationData].reverse())).toEqual(
            titlesOf(checkPresentationData),
        );
    });

    it('в каждой колонке место на узкой раскладке растёт сверху вниз', () => {
        for (const column of splitReportColumns(checkPresentationData)) {
            const orders = column.entries.map(entry => entry.narrowOrder);
            expect(orders).toEqual([...orders].sort((a, b) => a - b));
        }
    });

    it('пункта нет на портале — он выпадает, остальные на своих местах', () => {
        expect(titlesOf(without('op_xvost_desire'))).toEqual([
            [
                'ДОЛЖНОСТЬ СОБЕСЕДНИКА',
                DATE,
                'РЕАКЦИЯ НА ЦЕНУ',
                'О ЧЁМ ДОГОВОРИЛИСЬ',
            ],
            [
                'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ',
                'КОМПЛЕКТ И ЦЕНА',
                'КТО И КАК ПРИНИМАЕТ РЕШЕНИЕ',
                'ПЛАНЫ ПО КОМПАНИИ',
            ],
        ]);
    });

    it('нет первого пункта — дата первой в левой колонке и в узкой', () => {
        const items = without('op_pres_interlocutor_post');

        expect(titlesOf(items)[0]).toEqual([
            DATE,
            'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ',
            'РЕАКЦИЯ НА ЦЕНУ',
            'О ЧЁМ ДОГОВОРИЛИСЬ',
        ]);
        expect(narrowTitlesOf(items).slice(0, 2)).toEqual([
            DATE,
            'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ',
        ]);
    });

    it('шаблон короче — колонки из того, что есть', () => {
        const items = without(
            'op_xvost_price_reaction',
            'op_xvost_decision_process',
            'op_xvost_decision_way',
            'op_pres_company_plan',
        );

        expect(titlesOf(items)).toEqual([
            ['ДОЛЖНОСТЬ СОБЕСЕДНИКА', DATE, 'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ'],
            ['С КАКОЙ СИСТЕМОЙ РАБОТАЕТ', 'КОМПЛЕКТ И ЦЕНА'],
        ]);
    });

    it('пунктов нет — две пустые колонки', () => {
        expect(titlesOf([])).toEqual([[], []]);
    });
});
