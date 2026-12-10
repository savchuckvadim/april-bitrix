import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
    HostFrame,
    SectionCard,
    type HostFrameProps,
    type SectionCardProps,
} from '@workspace/april-ui/surfaces';

/**
 * Метки для оформления по чертам темы (theme-traits.css): по ним CSS у схем
 * «как часть Битрикса» гасит рамки, кромки и подложку фрейма. Без меток
 * правило молча промахивается — поэтому проверяем разметку.
 */
const card = (props: Partial<SectionCardProps>): string =>
    renderToStaticMarkup(
        // children — третьим аргументом (правило react/no-children-prop),
        // поэтому пропсы без него приводим к полному типу.
        createElement(
            SectionCard,
            { title: 'Планируем', ...props } as SectionCardProps,
            'тело',
        ),
    );

describe('SectionCard — метки черт темы', () => {
    it('кромка в цвет события помечена tone', () => {
        const html = card({ tone: 'event', accent: true });
        expect(html).toContain('data-accent-edge="tone"');
        expect(html).not.toContain('data-card-state');
    });

    it('при ошибке кромка — сигнал, рамка состояния помечена', () => {
        const html = card({ tone: 'event', accent: true, state: 'error' });
        expect(html).toContain('data-accent-edge="state"');
        expect(html).toContain('data-card-state="error"');
    });

    it('без кромки — без меток кромки', () => {
        const html = card({});
        expect(html).not.toContain('data-accent-edge');
        expect(html).toContain('data-slot="card"');
    });
});

describe('HostFrame — метки каркаса', () => {
    it('внешний и внутренний слой помечены', () => {
        const html = renderToStaticMarkup(
            createElement(
                HostFrame,
                { framed: true } as HostFrameProps,
                'app',
            ),
        );
        expect(html).toContain('data-host-frame="outer"');
        expect(html).toContain('data-host-frame="inner"');
    });
});
