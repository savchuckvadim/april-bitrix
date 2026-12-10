import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// Поля клиента и контакт берутся из стора; здесь важно только их место.
vi.mock('./components/ReportConcurents', () => ({
    ReportConcurentsChoice: () => 'КОНКУРЕНТЫ-ЗАГЛУШКА',
    ReportConcurentDates: () => 'СРОКИ-ЗАГЛУШКА',
}));
vi.mock('./components/InterlocutorField', () => ({
    InterlocutorField: () => 'СОБЕСЕДНИК-ЗАГЛУШКА',
}));

import { checkPresentationData } from '../data/check-presentation';
import { EMPTY_DESIRE } from '../lib/check-presentation.desire';
import type { PresentationReportView } from '../lib/hooks/use-presentation-report';
import {
    PresentationReportLayout,
    type ReportMoreSlot,
} from './components/PresentationReportLayout';

/**
 * Компактная форма на странице (10.12.2026): два зеркальных блока сверху,
 * обязательные ряды, необязательное — под «Ещё»; поля одни на обе
 * раскладки.
 */
const view = (
    answers: Record<string, string> = {},
): PresentationReportView => ({
    fieldId: id => `f-${id}`,
    items: checkPresentationData,
    answers,
    desireOf: () => EMPTY_DESIRE,
    missingIds: [],
    isSaving: false,
    persistError: null,
    setAnswer: () => undefined,
    setDesireChoice: () => undefined,
    setDesireReason: () => undefined,
});

const COMMENT: ReportMoreSlot = {
    content: 'КОММЕНТАРИЙ-ЗАГЛУШКА',
    count: 1,
    filled: 0,
};

const render = (
    answers: Record<string, string> = {},
    more: ReportMoreSlot = COMMENT,
): string =>
    renderToStaticMarkup(
        createElement(PresentationReportLayout, { view: view(answers), more }),
    );

/** Тексты ячеек верхних блоков по сторонам, в порядке разметки. */
const sideTexts = (html: string, side: 'left' | 'right'): string[] =>
    html
        .split(`data-report-side="${side}"`)
        .slice(1)
        .map(chunk => chunk.slice(0, chunk.indexOf('data-report-side')));

describe('компактная форма — верхние блоки', () => {
    const html = render();

    it('строки друг напротив друга: слева собеседник, желание, дата; справа конкуренты, «сколько платят», сроки', () => {
        const left = sideTexts(html, 'left');
        const right = sideTexts(html, 'right');

        expect(left).toHaveLength(3);
        expect(right).toHaveLength(3);
        expect(left[0]).toContain('СОБЕСЕДНИК-ЗАГЛУШКА');
        expect(left[1]).toContain('Желание работать с Гарантом *');
        expect(left[2]).toContain('Плановая дата покупки');
        expect(right[0]).toContain('КОНКУРЕНТЫ-ЗАГЛУШКА');
        expect(right[1]).toContain('Сколько платят');
        expect(right[2]).toContain('СРОКИ-ЗАГЛУШКА');
    });

    it('на узкой — сначала левый блок, потом правый (CSS order)', () => {
        const orders = [
            ...html.matchAll(
                /data-report-side="(left|right)" class="[^"]*order-(\d)/g,
            ),
        ].map(match => `${match[1]}${match[2]}`);
        expect(orders).toEqual([
            'left1',
            'right4',
            'left2',
            'right5',
            'left3',
            'right6',
        ]);
    });
});

describe('компактная форма — обязательное и «Ещё»', () => {
    it('обязательные ряды на месте, «О чём договорились» — во всю ширину', () => {
        const html = render();

        for (const label of [
            'Комплект и цена *',
            'Реакция на цену *',
            'Кто и как принимает решение *',
            'О чём договорились *',
        ]) {
            expect(html).toContain(label);
        }
        const agreed = html.indexOf('О чём договорились *');
        const cell = html.lastIndexOf('<div class="min-w-0', agreed);
        expect(html.slice(cell, agreed)).toContain('@2xl:col-span-2');
    });

    it('пусто — «Ещё» свёрнуто, планы и комментарий спрятаны', () => {
        const html = render();

        expect(html).toContain('Ещё 2 поля');
        expect(html).toContain('aria-expanded="false"');
        expect(html).not.toContain('Планы по компании');
        expect(html).not.toContain('КОММЕНТАРИЙ-ЗАГЛУШКА');
    });

    it('в необязательном есть значение — «Ещё» раскрыто и считает заполненное', () => {
        const html = render({ op_pres_company_plan: 'Отправить КП' });

        expect(html).toContain('Ещё 2 поля · заполнено 1');
        expect(html).toContain('aria-expanded="true"');
        expect(html).toContain('Планы по компании');
        expect(html).toContain('Отправить КП');
        expect(html).toContain('КОММЕНТАРИЙ-ЗАГЛУШКА');
    });

    it('заполнен только комментарий — тоже раскрыто', () => {
        const html = render({}, { ...COMMENT, filled: 1 });

        expect(html).toContain('заполнено 1');
        expect(html).toContain('КОММЕНТАРИЙ-ЗАГЛУШКА');
    });

    it('поле каждого видимого пункта — ровно одно', () => {
        const html = render({ op_pres_company_plan: 'x' });
        for (const item of checkPresentationData) {
            if (item.code === 'op_pres_interlocutor_post') continue;
            const ids = html.match(new RegExp(`id="f-${item.id}"`, 'g')) ?? [];
            expect(ids).toHaveLength(1);
        }
    });
});
