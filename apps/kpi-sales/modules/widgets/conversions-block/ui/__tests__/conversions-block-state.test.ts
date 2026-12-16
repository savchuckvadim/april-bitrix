import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CONVERSIONS_BLOCK_TEXT } from '../../lib/conversions-block.texts';
import { ConversionsBlockState } from '../ConversionsBlockState';

/*
 * Блок «Конверсии», пока считать не из чего: грузятся — загрузка; не
 * загрузились — текст про «Повторить» без спиннера.
 */

const render = (status: 'pending' | 'failed'): string =>
    renderToStaticMarkup(
        createElement(ConversionsBlockState, { scope: 'merged', status }),
    );

describe('ConversionsBlockState', () => {
    it('грузятся — загрузка со спиннером', () => {
        const markup = render('pending');
        expect(markup).toContain(CONVERSIONS_BLOCK_TEXT.pending);
        expect(markup).toContain('animate-spin');
    });

    it('не загрузились — текст без спиннера', () => {
        const markup = render('failed');
        expect(markup).toContain('Данные для конверсий не загрузились');
        expect(markup).not.toContain('animate-spin');
    });
});
