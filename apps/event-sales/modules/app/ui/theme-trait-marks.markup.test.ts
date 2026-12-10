import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

describe('стопки карточек — метка data-card-stack', () => {
    /*
     * По метке theme-traits.css раздвигает карточки при flatCards: ореолы
     * «Отчёт»/«С кем говорили» и «Комментария» не сливаются. Компоненты
     * тянут стор — проверяем исходник, а не рендер.
     */
    const source = (path: string): string =>
        readFileSync(resolve(__dirname, '../../widgets/EventItem/ui', path), 'utf8');

    it('колонка отчёта и её верхний ряд помечены', () => {
        const report = source('report/ReportColumn.tsx');
        expect(report.match(/data-card-stack/g)?.length).toBeGreaterThanOrEqual(2);
    });

    it('раскладка дела и правая колонка помечены и стоят на gap', () => {
        const item = source('EventItem.tsx');
        expect(item.match(/data-card-stack/g)?.length).toBeGreaterThanOrEqual(3);
        expect(item).not.toContain('space-y-3 lg:sticky');
    });
});
