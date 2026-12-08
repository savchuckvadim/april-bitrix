import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// Родные контролы пунктов живут на всём сторе приложения; здесь важна
// только раскладка окна — вместо контрола его вид текстом.
vi.mock('./PreflightItemControl', () => ({
    PreflightItemControl: ({ kind }: { kind: string }) => `контрол:${kind}`,
}));

import {
    PREFLIGHT_ITEMS,
    type PreflightItemKind,
} from '@/modules/processes/event/lib/send-preflight';
import {
    groupPreflightItems,
    preflightDialogLayout,
} from '@/modules/processes/event/lib/send-preflight-sections';
import { PreflightDialogBody } from './PreflightDialogBody';

/**
 * Окно «Осталось заполнить» (04.12.2026): разделы — колонками рядом, слева
 * направо по порядку, одна прокрутка на все; кнопки — под колонками во всю
 * ширину, вне прокрутки.
 */
const render = (...kinds: PreflightItemKind[]): string => {
    const sections = groupPreflightItems(
        kinds.map(kind => PREFLIGHT_ITEMS[kind]),
    );
    return renderToStaticMarkup(
        createElement(PreflightDialogBody, {
            sections,
            columns: preflightDialogLayout(sections).columns,
            wideSection: preflightDialogLayout(sections).wideSection,
            doneKinds: new Set<PreflightItemKind>(),
            isReady: false,
            inProgress: false,
            onClose: () => undefined,
            onSend: () => undefined,
        }),
    );
};

const count = (html: string, pattern: RegExp): number =>
    (html.match(pattern) ?? []).length;

describe('окно «Осталось заполнить» — колонки в ширину', () => {
    const html = render('comment', 'planName', 'presentationReport');

    it('три раздела — три колонки, слева направо по порядку', () => {
        expect(count(html, /<section/g)).toBe(3);
        expect(html).toContain('@3xl:grid-cols-3');

        const planning = html.indexOf('aria-label="Планирование"');
        const report = html.indexOf('aria-label="Отчёт и чек-лист"');
        const beforeSend = html.indexOf('aria-label="Ещё перед отправкой"');
        expect(planning).toBeGreaterThanOrEqual(0);
        expect(report).toBeGreaterThan(planning);
        expect(beforeSend).toBeGreaterThan(report);
    });

    it('одна прокрутка на все колонки, кнопки — после неё, вне колонок', () => {
        expect(html.startsWith('<div class="@container')).toBe(true);
        expect(count(html, /overflow-y-auto/g)).toBe(1);
        // Последняя колонка закрывает сетку и прокрутку — дальше строка
        // «что мешает отправке» (если есть) и кнопки.
        expect(html).toMatch(
            /<\/section><\/div><\/div>(<p data-preflight-missing[^>]*>[^<]*<\/p>)?<div data-preflight-actions="true"[^>]*><button/,
        );
        const actions = html.slice(html.indexOf('data-preflight-actions'));
        expect(actions).toContain('Вернуться к форме');
        expect(actions).toContain('Отправить');
        expect(actions).not.toContain('<section');
    });

    it('два раздела — две колонки, один — без сетки колонок', () => {
        const two = render('planName', 'comment');
        expect(count(two, /<section/g)).toBe(2);
        expect(two).toContain('@lg:grid-cols-2');

        const one = render('planName', 'planType');
        expect(count(one, /<section/g)).toBe(1);
        expect(one).not.toContain('grid-cols-');
    });

    it('название следующего дела подписано «Название следующего дела»', () => {
        expect(html).toContain('Название следующего дела');
        expect(html).not.toContain('О чём договорились');
    });
});

describe('окно «Осталось заполнить» — что мешает отправке', () => {
    it('незаполненное перечислено над кнопками', () => {
        const html = render('planType', 'presentationReport');
        const hint = html.slice(html.indexOf('data-preflight-missing'));
        expect(hint).toContain('Чтобы отправить, заполните:');
        expect(hint).toContain(PREFLIGHT_ITEMS.planType.label);
    });

    it('отчёт о презентации рядом с планированием — на две колонки', () => {
        const html = render('planType', 'presentationReport');
        expect(html).toContain('@3xl:col-span-2');
    });
});
