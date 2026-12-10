import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it, vi } from 'vitest';

/*
 * Применимость отчёта к событию (презентация проведена, отдел продаж…) —
 * не предмет этого теста: пустые пункты задаёт тест, как их отдал бы
 * селектор отправки.
 */
const missing = vi.hoisted(() => ({ current: [] as string[] }));
vi.mock('../lib/check-presentation.selectors', () => ({
    selectPresentationReportMissingIds: () => missing.current,
}));

import { checkPresentationData } from '../data/check-presentation';
import {
    afterPresentationActions,
    afterPresentationReducer,
} from '../model/AfterPresentationSlice';
import { PreflightPresentationReport } from './PreflightPresentationReport';

const render = (): string => {
    const store = configureStore({
        reducer: { afterPresentation: afterPresentationReducer },
    });
    store.dispatch(
        afterPresentationActions.setInitialized({
            items: checkPresentationData,
        }),
    );
    return renderToStaticMarkup(
        // eslint-disable-next-line react/no-children-prop -- без JSX в .test.ts: обязательный children у Provider по типам передаётся только пропом
        createElement(Provider, {
            store,
            children: createElement(PreflightPresentationReport),
        }),
    );
};

describe('отчёт о презентации в окне «Осталось заполнить»', () => {
    it('рисует только пункты, пустые в момент открытия окна', () => {
        missing.current = ['op_xvost_desire'];
        const html = render();

        expect(html).toContain('Желание работать с Гарантом *');
        for (const filled of [
            'Комплект и цена *',
            'Реакция на цену *',
            'Кто и как принимает решение *',
            'О чём договорились *',
        ]) {
            expect(html).not.toContain(filled);
        }
    });

    it('пустых несколько — все они, в порядке формы', () => {
        missing.current = ['op_xvost_decision_way', 'op_xvost_offered'];
        const html = render();

        const offered = html.indexOf('Комплект и цена *');
        const way = html.indexOf('О чём договорились *');
        expect(offered).toBeGreaterThanOrEqual(0);
        expect(way).toBeGreaterThan(offered);
        expect(html).not.toContain('Желание работать с Гарантом *');
    });
});
