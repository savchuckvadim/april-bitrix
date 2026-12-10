import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it, vi } from 'vitest';

// «Собеседник» берёт контакт из стора — здесь важно только, что поле одно.
vi.mock('./components/InterlocutorField', async () => {
    const react = await import('react');
    return { InterlocutorField: () => react.createElement('textarea') };
});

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
 * пункта одно поле, короткие подпись и плейсхолдер, вопросы — подсказкой
 * «?»; поля начинаются с одной строки; окно предпроверки рисует только
 * переданные пункты.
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

    it('короткие подпись и плейсхолдер, вопросы — подсказкой «?»', () => {
        const html = renderItem(byCode('op_xvost_offered'));

        expect(html).toContain('>Комплект и цена *</label>');
        expect(html).toContain('placeholder="Какой комплект и по какой цене"');
        expect(html).toContain('aria-label="Что написать: Комплект и цена *"');
        expect(html).not.toContain('КОМПЛЕКТ И ЦЕНА');
    });

    it('ответ прежней формы с подвопросами стоит в этом одном поле', () => {
        const html = renderItem(byCode('op_xvost_offered'), {
            op_xvost_offered: 'Проф\n2. По какой цене — 15 000',
        });

        expect(count(html, /<textarea/g)).toBe(1);
        expect(html).toContain('2. По какой цене — 15 000');
    });

    it('«Желание» — три варианта и причина в той же строке, без служебной подсказки', () => {
        const html = renderItem(byCode('op_xvost_desire'));

        expect(count(html, /role="radio"/g)).toBe(3);
        for (const label of ['Хочу', 'Не хочу', 'Не выяснил']) {
            expect(html).toContain(`>${label}</button>`);
        }
        expect(html).toContain('placeholder="Причина"');
        expect(html).not.toContain('Выберите');
    });

    it('«Сколько платят» — в поле только ввод менеджера, без собранных конкурентов и сроков', () => {
        const html = renderItem(byCode('op_5k_competitor'), {
            op_5k_competitor:
                'Консультант · оплачено до 31.12.2026 · платят: 15 000 в месяц',
        });

        expect(html).toContain('>Сколько платят</label>');
        expect(html).toContain('>15 000 в месяц</textarea>');
        expect(html).not.toContain('оплачено до');
    });
});

describe('стартовая высота полей', () => {
    it('поле начинается с одной строки', () => {
        const html = renderItem(byCode('op_xvost_price_reaction'));

        expect(html).toContain('rows="1"');
        expect(html).toContain('min-height:calc(1lh + 1rem + 2px)');
    });

    it('«О чём договорились» — минимум две строки', () => {
        const html = renderItem(byCode('op_xvost_decision_way'));

        expect(html).toContain('rows="2"');
        expect(html).toContain('min-height:calc(2lh + 1rem + 2px)');
    });

    it('поле растёт по тексту до потолка, мышью не тянется', () => {
        const html = renderItem(byCode('op_xvost_decision_way'));

        expect(html).toContain('max-height:calc(12lh + 1rem + 2px)');
        expect(html).toContain('resize-none');
        expect(html).not.toContain('resize-y');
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

        expect(html).toContain('Желание работать с Гарантом *');
        expect(html).toContain('Комплект и цена *');
        for (const gone of [
            'Собеседник',
            'Сколько платят',
            'Реакция на цену',
            'Кто и как принимает решение',
            'О чём договорились',
            'Планы по компании',
            'Плановая дата покупки',
            'Ещё ',
        ]) {
            expect(html).not.toContain(gone);
        }
    });

    it('у края окна есть место под красную рамку поля — прокрутка её не срезает', () => {
        const html = renderPreflight(['op_xvost_decision_way']);

        expect(html).toMatch(
            /^<div class="grid gap-3 @lg:grid-cols-2 p-\[3px\]"/,
        );
    });

    it('в окне нет строки «Конкуренты»', () => {
        const html = renderPreflight(['op_5k_competitor']);

        expect(html).toContain('Сколько платят');
        expect(html).not.toContain('>Конкуренты<');
    });
});
