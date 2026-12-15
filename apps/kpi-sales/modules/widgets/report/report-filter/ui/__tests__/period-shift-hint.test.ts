import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PeriodShiftHint } from '../PeriodShiftHint';

/*
 * Подсказка в панели фильтров, когда стрелками в шапке открыт не период
 * фильтра (решение владельца 15.12).
 */

describe('PeriodShiftHint', () => {
    it('«Сейчас открыт: ноябрь 2026 — вернуться к текущему»', () => {
        const markup = renderToStaticMarkup(
            createElement(PeriodShiftHint, {
                label: 'ноябрь 2026',
                onReturn: () => undefined,
            }),
        );
        const text = markup.replace(/<[^>]+>/g, '');
        expect(text).toBe('Сейчас открыт: ноябрь 2026 — вернуться к текущему');
        expect(markup).toContain('<button type="button"');
    });
});
