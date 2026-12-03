import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { checkPresentationData } from '../data/check-presentation';
import { EMPTY_DESIRE } from '../lib/check-presentation.desire';
import type { PresentationReportView } from '../lib/hooks/use-presentation-report';
import {
    afterPresentationActions,
    afterPresentationReducer,
} from '../model/AfterPresentationSlice';
import {
    CheckPresentationFieldType,
    type CheckPresentationItem,
} from '../type/check-presentation-type';
import { PresentationReportItem } from './components/PresentationReportItem';
import { PresentationReport } from './PresentationReport';

/**
 * Разметка формы отчёта о презентации (рендер в строку, без DOM): у каждого
 * пункта одно поле, без разбивки на подвопросы; поля стартуют низкими;
 * окно предпроверки рисует только переданные пункты.
 */
const view = (
    answers: Record<string, string> = {},
): PresentationReportView => ({
    fieldId: id => `f-${id}`,
    items: [],
    answers,
    desireOf: () => EMPTY_DESIRE,
    missingIds: [],
    isSaving: false,
    persistError: null,
    setAnswer: () => undefined,
    setDesireChoice: () => undefined,
    setDesireReason: () => undefined,
});

const renderItem = (
    item: CheckPresentationItem,
    answers: Record<string, string> = {},
): string =>
    renderToStaticMarkup(
        createElement(PresentationReportItem, { item, view: view(answers) }),
    );

const byCode = (code: string): CheckPresentationItem => {
    const item = checkPresentationData.find(entry => entry.code === code);
    if (!item) throw new Error(`нет пункта ${code}`);
    return item;
};

const count = (html: string, pattern: RegExp): number =>
    (html.match(pattern) ?? []).length;

const REPORT_POINTS = checkPresentationData.filter(
    item => item.type !== CheckPresentationFieldType.DATE,
);

describe('пункт отчёта — одно поле', () => {
    it.each(REPORT_POINTS.map(item => [item.title, item] as const))(
        '«%s»: одно поле ввода, без разбивки и «общего ответа»',
        (_title, item) => {
            const html = renderItem(item);

            expect(count(html, /<textarea/g)).toBe(1);
            expect(html).not.toContain('Развернуть подробно');
            expect(html).not.toContain('Общий ответ');
            expect(html).not.toContain('aria-pressed');
        },
    );

    it('вопросы пункта — плейсхолдером поля', () => {
        const html = renderItem(byCode('op_xvost_offered'));

        expect(html).toContain(
            'placeholder="Какой комплект предложили\nПо какой цене"',
        );
    });

    it('ответ прежней формы с подвопросами стоит в этом одном поле', () => {
        const html = renderItem(byCode('op_xvost_offered'), {
            op_xvost_offered: 'Проф\n2. По какой цене — 15 000',
        });

        expect(count(html, /<textarea/g)).toBe(1);
        expect(html).toContain('2. По какой цене — 15 000');
    });

    it('«Желание» — три варианта переключателя', () => {
        const html = renderItem(byCode('op_xvost_desire'));

        expect(count(html, /role="radio"/g)).toBe(3);
        for (const label of ['Хочу', 'Не хочу', 'Не выяснил']) {
            expect(html).toContain(`>${label}</button>`);
        }
    });
});

describe('стартовая высота полей', () => {
    it('пункт с одним вопросом — две строки', () => {
        const html = renderItem(byCode('op_xvost_price_reaction'));

        expect(html).toContain('rows="2"');
        expect(html).toContain('min-height:calc(2lh + 1rem + 2px)');
    });

    it('пункт с тремя вопросами — три строки, плейсхолдер целиком', () => {
        const html = renderItem(byCode('op_5k_competitor'));

        expect(html).toContain('rows="3"');
        expect(html).toContain('min-height:calc(3lh + 1rem + 2px)');
    });

    it('поле растёт до потолка и тянется вручную', () => {
        const html = renderItem(byCode('op_xvost_decision_way'));

        expect(html).toContain('max-height:calc(12lh + 1rem + 2px)');
        expect(html).toContain('resize-y');
    });
});

/*
 * Окно «Осталось заполнить»: форма получает снимок пустых пунктов и рисует
 * ровно их — и пункт, заполненный уже в окне, остаётся на месте.
 */
describe('форма в окне предпроверки', () => {
    const renderPreflight = (onlyIds: readonly string[]): string => {
        const store = configureStore({
            reducer: { afterPresentation: afterPresentationReducer },
        });
        store.dispatch(
            afterPresentationActions.setInitialized({
                items: checkPresentationData,
            }),
        );
        // «Желание» заполнили прямо в окне — после снимка.
        store.dispatch(
            afterPresentationActions.setDesireChoice({
                id: 'op_xvost_desire',
                choice: 'unknown',
            }),
        );
        return renderToStaticMarkup(
            // eslint-disable-next-line react/no-children-prop -- без JSX в .test.ts: обязательный children у Provider по типам передаётся только пропом
            createElement(Provider, {
                store,
                children: createElement(PresentationReport, { onlyIds }),
            }),
        );
    };

    it('только пункты снимка, заполненный в окне — на месте', () => {
        const html = renderPreflight(['op_xvost_desire', 'op_xvost_offered']);

        expect(html).toContain('ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ');
        expect(html).toContain('КОМПЛЕКТ И ЦЕНА');
        for (const gone of [
            'ДОЛЖНОСТЬ СОБЕСЕДНИКА',
            'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ',
            'РЕАКЦИЯ НА ЦЕНУ',
            'КТО И КАК ПРИНИМАЕТ РЕШЕНИЕ',
            'О ЧЁМ ДОГОВОРИЛИСЬ',
            'ПЛАНЫ ПО КОМПАНИИ',
            'Плановая дата покупки',
        ]) {
            expect(html).not.toContain(gone);
        }
    });

    it('в окне нет блока «Конкуренты»', () => {
        const html = renderPreflight(['op_5k_competitor']);

        expect(html).toContain('С КАКОЙ СИСТЕМОЙ РАБОТАЕТ');
        expect(html).not.toContain('Конкуренты');
    });
});
