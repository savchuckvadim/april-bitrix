import { describe, expect, it } from 'vitest';
import { buildPlanAnnotations } from '../plan-annotations.util';
import type { PlanAchievementRow } from '../plan-achievement.util';
import { INDICATORS } from './plan-columns.fixtures';

/** Иванов: звонки — план 10, факт 5 (50 %); презентации — план 4, факт 4. */
const ROWS: PlanAchievementRow[] = [
    {
        userId: 1,
        userName: 'Иванов',
        cells: INDICATORS.map(indicator => {
            if (indicator.code === 'calls_done') {
                return { code: indicator.code, plan: 10, fact: 5, percent: 0.5 };
            }
            if (indicator.code === 'presentations_done') {
                return { code: indicator.code, plan: 4, fact: 4, percent: 1 };
            }
            return { code: indicator.code, plan: null, fact: 0, percent: null };
        }),
    },
];

describe('buildPlanAnnotations', () => {
    it('без колонки плана — «⌖ план · %»', () => {
        const annotations = buildPlanAnnotations('kpi', INDICATORS, ROWS, 0.5);
        expect(annotations.get('1:call_done')?.text).toBe('⌖ 10 · 50%');
        expect(annotations.get('1:presentation_done')?.text).toBe('⌖ 4 · 100%');
    });

    it('у показателя с колонкой плана — только процент, подсказка полная', () => {
        const annotations = buildPlanAnnotations(
            'kpi',
            INDICATORS,
            ROWS,
            0.5,
            new Set(['calls_done']),
        );
        const calls = annotations.get('1:call_done');
        expect(calls?.text).toBe('⌖ 50%');
        expect(calls?.tooltip).toContain('пересчитан на выбранный период: 10.');
        expect(calls?.tooltip).toContain('Факт: 5 · выполнение 50%.');
        // Показатель без колонки плана — как раньше
        expect(annotations.get('1:presentation_done')?.text).toBe('⌖ 4 · 100%');
    });

    describe('план меньше единицы (месячная норма за день, выходной)', () => {
        const rowsWith = (plan: number, fact: number): PlanAchievementRow[] => [
            {
                userId: 1,
                userName: 'Иванов',
                cells: INDICATORS.map(({ code }) => ({
                    code,
                    plan,
                    fact,
                    percent: plan ? fact / plan : null,
                })),
            },
        ];
        const at = (plan: number, fact: number, codes: string[] = []) =>
            buildPlanAnnotations(
                'kpi',
                INDICATORS,
                rowsWith(plan, fact),
                1,
                new Set(codes),
            ).get('1:call_done');

        it('без процента: план 0,1, продажа одна — не «1000 %»', () => {
            const annotation = at(0.1, 1);
            expect(annotation?.text).toBe('⌖ 0,1');
            expect(annotation?.className).toBe('text-muted-foreground');
            expect(annotation?.tooltip).not.toContain('выполнение');
        });

        it('с колонкой плана подстроки нет совсем', () => {
            expect(at(0.1, 1, ['calls_done'])).toBeUndefined();
        });

        it('план ноль — подстроки нет: ни «0», ни «—»', () => {
            expect(at(0, 3)).toBeUndefined();
            expect(at(0, 3, ['calls_done'])).toBeUndefined();
        });

        it('план единица и больше — процент как раньше', () => {
            expect(at(1, 2)?.text).toBe('⌖ 1 · 200%');
        });
    });

    describe('сегодняшний день: темпа ещё нет', () => {
        const today = buildPlanAnnotations('kpi', INDICATORS, ROWS, 0);

        it('план не выполнен — спокойный цвет, а не зелёный', () => {
            const calls = today.get('1:call_done');
            expect(calls?.text).toBe('⌖ 10 · 50%');
            expect(calls?.className).toBe('text-muted-foreground');
            expect(calls?.tooltip).toContain('темп пока не оцениваем');
        });

        it('план выполнен — зелёный и сегодня', () => {
            expect(today.get('1:presentation_done')?.className).toBe(
                'text-success',
            );
        });

        it('прошедший период оценивается как раньше', () => {
            const past = buildPlanAnnotations('kpi', INDICATORS, ROWS, 1);
            expect(past.get('1:call_done')?.className).toBe('text-destructive');
            expect(past.get('1:call_done')?.tooltip).toContain(
                'Ожидаемый темп к сейчас: 100%.',
            );
        });
    });

    it('только показатели своего источника', () => {
        const annotations = buildPlanAnnotations(
            'calling',
            INDICATORS,
            ROWS,
            0.5,
            new Set(['calls_done']),
        );
        expect(annotations.size).toBe(0);
    });
});
