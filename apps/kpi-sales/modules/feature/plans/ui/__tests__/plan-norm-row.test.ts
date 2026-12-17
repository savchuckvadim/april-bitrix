import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { groupPlanNorms } from '../../lib/plan-norms-view.util';
import { PLANS_BY_DAY_TEXT } from '../../lib/plans-by-day.texts';
import type { PlanNorm } from '../../model/plans-by-day.types';
import { PlanNormRow } from '../by-day/PlanNormRow';

/*
 * Строка нормы в списке «Нормы». Перенесённая личная «30 в месяц,
 * всегда», которую с 17.12.2026 перекрыла общая «2 в день», — не
 * «действует всегда», а приглушённо «перекрыта общей нормой с
 * 17.12.2026»; общая — действует с 17.12.2026.
 */

const T = PLANS_BY_DAY_TEXT.norms;

const norm = (patch: Partial<PlanNorm>): PlanNorm => ({
    id: 'id',
    userId: null,
    code: 'presentations_done',
    periodUnit: 'month',
    value: 30,
    validFrom: '2000-01-01',
    status: 'active',
    overriddenFrom: null,
    createdBy: null,
    createdAt: null,
    ...patch,
});

const NORMS = [
    norm({
        id: 'personal',
        userId: 25,
        status: 'overridden',
        overriddenFrom: '2026-12-17',
    }),
    norm({
        id: 'common',
        periodUnit: 'day',
        value: 2,
        validFrom: '2026-12-17',
    }),
];

const renderRow = (userId: number | null): string => {
    const group = groupPlanNorms(NORMS, ['presentations_done']).find(
        item => item.userId === userId,
    );
    if (!group) throw new Error('нет группы нормы');
    return renderToStaticMarkup(
        createElement(
            'table',
            null,
            createElement(
                'tbody',
                null,
                createElement(PlanNormRow, {
                    group,
                    indicatorName: 'Презентации',
                    employeeName: 'Елена Буслаева',
                    onHistory: () => undefined,
                }),
            ),
        ),
    );
};

describe('строка нормы: личная, перекрытая общей нормой', () => {
    it('подпись «перекрыта общей нормой с 17.12.2026», значение приглушено, не «всегда» и не «ещё не действует»', () => {
        const html = renderRow(25);

        expect(html).toContain(T.overriddenBy('17.12.2026'));
        expect(html).toContain('перекрыта общей нормой с 17.12.2026');
        expect(html).toContain(
            '<span class="text-muted-foreground">30 в месяц</span>',
        );
        expect(html).not.toContain(`>${T.always}<`);
        expect(html).not.toContain(T.notStarted);
    });

    it('общая норма — действует: значение и дата начала без подписи о перекрытии', () => {
        const html = renderRow(null);

        expect(html).toContain('2 в день');
        expect(html).toContain('17.12.2026');
        expect(html).not.toContain('перекрыта');
    });
});
