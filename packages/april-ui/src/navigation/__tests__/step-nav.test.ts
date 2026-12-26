import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StepNav } from '../StepNav';
import { stepButtonName, stepMarkerKind } from '../step-nav.util';
import type { StepNavItem } from '../step-nav.types';

const STEPS: StepNavItem[] = [
    { code: 'params', label: 'Параметры', state: 'done' },
    { code: 'complect', label: 'Комплект', state: 'current' },
    { code: 'prices', label: 'Цены', state: 'upcoming' },
    { code: 'document', label: 'Документ', state: 'upcoming', disabled: true },
];

describe('вид точки шага', () => {
    it('пройденный, текущий и будущий шаг — каждый своя точка', () => {
        expect(stepMarkerKind({ state: 'done' })).toBe('done');
        expect(stepMarkerKind({ state: 'current' })).toBe('current');
        expect(stepMarkerKind({ state: 'upcoming' })).toBe('upcoming');
    });

    it('закрытый шаг приглушён, пройден он или ещё впереди', () => {
        expect(stepMarkerKind({ state: 'done', disabled: true })).toBe('locked');
        expect(stepMarkerKind({ state: 'upcoming', disabled: true })).toBe('locked');
    });

    it('текущий шаг остаётся текущим, когда переходы закрыты', () => {
        expect(stepMarkerKind({ state: 'current', disabled: true })).toBe('current');
    });
});

describe('строка шагов точками', () => {
    const markup = renderToStaticMarkup(
        createElement(StepNav, { steps: STEPS, size: 'compact', marker: 'dot' }),
    );

    it('цифр и галок нет, у каждого шага точка своего вида', () => {
        expect(markup).not.toMatch(/>\d+</);
        expect(markup).not.toContain('<svg');
        expect(markup.match(/data-step-marker="([a-z]+)"/g)).toEqual([
            'data-step-marker="done"',
            'data-step-marker="current"',
            'data-step-marker="upcoming"',
            'data-step-marker="locked"',
        ]);
    });

    it('подписи шагов на месте, текущий помечен для читалки', () => {
        for (const step of STEPS) expect(markup).toContain(step.label);
        expect(markup.match(/aria-current="step"/g)).toHaveLength(1);
    });

    it('имя кнопки шага несёт номер и название: «Шаг 2: Комплект»', () => {
        expect(stepButtonName(2, 'Комплект')).toBe('Шаг 2: Комплект');
        STEPS.forEach((step, index) => {
            const name = `Шаг ${index + 1}: ${step.label}`;
            expect(markup).toContain(`aria-label="${name}"`);
            expect(markup).toContain(`title="${name}"`);
        });
        // на узком экране подпись не текущего шага скрыта: имя даёт сама кнопка
        expect(markup).toContain('hidden md:inline');
    });

    it('точки различаются размером, заливкой и обводкой', () => {
        expect(markup).toMatch(/data-step-marker="current"[^>]*><span class="[^"]*size-3[^"]*bg-primary/);
        expect(markup).toMatch(/data-step-marker="done"[^>]*><span class="[^"]*size-2[^"]*bg-primary/);
        expect(markup).toMatch(/data-step-marker="upcoming"[^>]*><span class="[^"]*size-2[^"]*border /);
        expect(markup).toMatch(/data-step-marker="locked"[^>]*><span class="[^"]*size-1\.5/);
    });
});

describe('строка шагов с номерами — вид по умолчанию', () => {
    const markup = renderToStaticMarkup(createElement(StepNav, { steps: STEPS }));

    it('номера и галка пройденного шага остаются, точек нет', () => {
        expect(markup).toContain('>2<');
        expect(markup).toContain('>3<');
        expect(markup).toContain('<svg');
        expect(markup).not.toContain('data-step-marker');
    });

    it('имя кнопки — номер и подпись, как раньше: aria-label и title не добавляются', () => {
        // у самой навигации имя есть («Шаги»), у кнопок шагов своего нет
        expect(markup.match(/aria-label="/g)).toHaveLength(1);
        expect(markup).not.toContain('aria-label="Шаг 1: ');
        expect(markup).not.toContain('title=');
    });
});
