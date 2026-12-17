import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PLAN_NORMS_NOW_TEXT } from '../../lib/plan-norms-now.texts';
import {
    groupPlanNorms,
    normStatusText,
} from '../../lib/plan-norms-view.util';
import type { PlanNorm } from '../../model/plans-by-day.types';
import { PlanNormsHistory } from '../by-day/PlanNormsHistory';

/*
 * «История норм» свёрнута по умолчанию; в ней — и перекрытые общей
 * нормой личные, которых нет в основном списке. Состояния версий:
 * действует / перекрыта общей нормой с … / заменена / с ДД.ММ.ГГГГ —
 * будущая.
 */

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
        id: 'old',
        userId: 25,
        status: 'overridden',
        overriddenFrom: '2026-12-17',
    }),
    norm({ id: 'common', periodUnit: 'day', value: 2, validFrom: '2026-12-17' }),
];

const render = (): string =>
    renderToStaticMarkup(
        createElement(PlanNormsHistory, {
            groups: groupPlanNorms(NORMS, ['presentations_done']),
            indicatorName: () => 'Презентации',
            employeeName: userId =>
                userId === null ? 'Все сотрудники' : 'Елена Буслаева',
            onHistory: () => undefined,
        }),
    );

describe('история норм', () => {
    it('свёрнута по умолчанию: details без open, заголовок с числом норм', () => {
        const html = render();

        expect(html).toMatch(/^<details(?![^>]*\bopen\b)/);
        expect(html).toContain(`${PLAN_NORMS_NOW_TEXT.history} (2)`);
    });

    it('внутри — перекрытая общей нормой личная с подписью', () => {
        const html = render();

        expect(html).toContain('Елена Буслаева');
        expect(html).toContain('перекрыта общей нормой с 17.12.2026');
    });

    it('состояния версий словами', () => {
        expect(normStatusText(norm({ status: 'active' }))).toBe('действует');
        expect(normStatusText(norm({ status: 'superseded' }))).toBe('заменена');
        expect(
            normStatusText(
                norm({ status: 'future', validFrom: '2027-01-01' }),
            ),
        ).toBe('с 01.01.2027 — будущая');
        expect(
            normStatusText(
                norm({ status: 'overridden', overriddenFrom: '2026-12-17' }),
            ),
        ).toBe('перекрыта общей нормой с 17.12.2026');
    });
});
