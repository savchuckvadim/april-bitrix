import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { OfferPdfTextPicture } from '../../../model/types';
import { PictureTextField, type PictureTextFieldProps } from '../PictureTextField';
import { TextPictureGrid, type TextPictureGridProps } from '../TextPictureGrid';

// за картинками в сеть не ходим: окно выбора в разметке закрыто
vi.mock('../../../lib/api/offer-pdf.api', () => ({
    offerPdfApi: { listPictures: () => Promise.resolve([]) },
    readOfferPdfError: () => Promise.resolve(''),
}));

const picture = (code: string, word: string): OfferPdfTextPicture => ({
    code,
    word,
    tag: `[${word}]`,
    image: `data:image/png;base64,${code}`,
});

const PICTURES = [picture('gift', 'подарок'), picture('handshake', 'рукопожатие')];

const field = (props: Partial<PictureTextFieldProps> = {}): string =>
    renderToStaticMarkup(
        createElement(PictureTextField, {
            id: 'phrase',
            label: 'Фраза об акции',
            value: '[подарок] Месяц в подарок',
            onCommit: () => undefined,
            maxLength: 500,
            placeholder: 'Печатается под таблицей цен',
            ...props,
        }),
    );

const grid = (props: Partial<TextPictureGridProps> = {}): string =>
    renderToStaticMarkup(
        createElement(TextPictureGrid, {
            pictures: PICTURES,
            loading: false,
            failed: false,
            fits: () => true,
            onPick: () => undefined,
            ...props,
        }),
    );

describe('поле с картинками', () => {
    it('в поле стоит тег как есть, у подписи кнопка с именем поля', () => {
        const html = field();
        expect(html).toContain('value="[подарок] Месяц в подарок"');
        expect(html).toContain('maxLength="500"');
        expect(html).toContain('for="phrase"');
        expect(html).toContain('aria-label="Картинка в поле «Фраза об акции»"');
        expect(html).not.toContain('<textarea');
    });

    it('число строк задано: поле многострочное, подсказка под ним', () => {
        const html = field({ rows: 6, hint: 'Выделить фразу' });
        expect(html).toContain('<textarea');
        expect(html).toContain('rows="6"');
        expect(html).toContain('Выделить фразу');
    });
});

describe('список картинок', () => {
    it('у каждой картинки изображение из КП и слово тега', () => {
        const html = grid();
        expect(html).toContain('src="data:image/png;base64,gift"');
        expect(html).toContain('подарок</button>');
        expect(html).toContain('рукопожатие</button>');
        expect(html).not.toContain('disabled=""');
    });

    it('тег не помещается в поле: закрыта только его картинка', () => {
        const html = grid({ fits: tag => tag.length < 12 });
        expect(html.match(/disabled=""/g)).toHaveLength(1);
        expect(html).toMatch(/disabled=""[^>]*>.*рукопожатие/);
    });

    it('загрузка и неудача видны вместо списка', () => {
        expect(grid({ loading: true })).toContain('Загружаем картинки');
        const failed = grid({ failed: true });
        expect(failed).toContain('Картинки не загрузились');
        expect(failed).not.toContain('подарок');
    });
});
