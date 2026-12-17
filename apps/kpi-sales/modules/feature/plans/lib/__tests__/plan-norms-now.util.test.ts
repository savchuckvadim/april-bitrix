import { describe, expect, it } from 'vitest';
import type {
    PlanNorm,
    PlanNormActing,
} from '../../model/plans-by-day.types';
import {
    canApplyCommonNorm,
    newPlanText,
    normSinceShort,
    planNormsNow,
    withoutNormText,
} from '../plan-norms-now.util';

/*
 * Основной список норм — только то, что действует сейчас. Случай
 * владельца: перенесённые личные «30 в месяц, всегда» и общая «2 в день»
 * с 17.12.2026 — ровно одна строка общей нормы, перекрытые личные — только
 * в истории.
 */

const P = 'presentations_done';
const CALLS = 'calls_done';

const norm = (patch: Partial<PlanNorm>): PlanNorm => ({
    id: 'id',
    userId: null,
    code: P,
    periodUnit: 'month',
    value: 30,
    validFrom: '2000-01-01',
    status: 'active',
    overriddenFrom: null,
    createdBy: null,
    createdAt: null,
    ...patch,
});

const acting = (
    userId: number,
    normId: string | null,
    source: PlanNormActing['source'],
    code = P,
): PlanNormActing => ({ userId, code, normId, source });

const COMMON = norm({
    id: 'common',
    periodUnit: 'day',
    value: 2,
    validFrom: '2026-12-17',
});
const OVERRIDDEN = [25, 31, 40].map(userId =>
    norm({
        id: `old-${userId}`,
        userId,
        status: 'overridden',
        overriddenFrom: '2026-12-17',
    }),
);

describe('что действует сейчас (planNormsNow)', () => {
    it('общая норма без исключений — одна строка: общая, личных нет, перекрытые не показываются', () => {
        const [view] = planNormsNow(
            {
                norms: [...OVERRIDDEN, COMMON],
                acting: [25, 31, 40].map(id => acting(id, 'common', 'common')),
            },
            [P],
        );

        expect(view?.common?.id).toBe('common');
        expect(view?.personal).toEqual([]);
        expect(view?.withoutNorm).toEqual([]);
        expect(view?.future).toEqual([]);
    });

    it('исключения — действующие личные по acting сервера (своя сегодня важнее общей)', () => {
        const own = norm({ id: 'own', userId: 31, validFrom: '2026-12-17' });
        const [view] = planNormsNow(
            {
                norms: [...OVERRIDDEN, COMMON, own],
                acting: [
                    acting(25, 'common', 'common'),
                    acting(31, 'own', 'personal'),
                ],
            },
            [P],
        );

        expect(view?.common?.id).toBe('common');
        expect(view?.personal.map(item => item.id)).toEqual(['own']);
    });

    it('общей нет — действующие личные и кто без нормы', () => {
        const own = norm({ id: 'own', userId: 25 });
        const [view] = planNormsNow(
            {
                norms: [own],
                acting: [acting(25, 'own', 'personal'), acting(31, null, 'none')],
            },
            [P],
        );

        expect(view?.common).toBeNull();
        expect(view?.personal.map(item => item.id)).toEqual(['own']);
        expect(view?.withoutNorm).toEqual([31]);
    });

    it('будущие версии — по дате, общая первой; показатели — в порядке каталога', () => {
        const futureCommon = norm({
            id: 'f-common',
            status: 'future',
            validFrom: '2027-01-01',
        });
        const futureOwn = norm({
            id: 'f-own',
            userId: 25,
            status: 'future',
            validFrom: '2027-01-01',
        });
        const later = norm({
            id: 'f-later',
            status: 'future',
            validFrom: '2027-02-01',
        });
        const calls = norm({ id: 'calls', code: CALLS });

        const views = planNormsNow(
            { norms: [later, futureOwn, futureCommon, calls], acting: [] },
            [CALLS, P],
        );

        expect(views.map(view => view.code)).toEqual([CALLS, P]);
        expect(views[1]?.future.map(item => item.id)).toEqual([
            'f-common',
            'f-own',
            'f-later',
        ]);
    });

    it('прежний сервер без acting — исключения из версий «действует»', () => {
        const own = norm({ id: 'own', userId: 31, validFrom: '2026-12-17' });
        const [view] = planNormsNow({ norms: [...OVERRIDDEN, COMMON, own] }, [
            P,
        ]);

        expect(view?.personal.map(item => item.id)).toEqual(['own']);
        expect(view?.withoutNorm).toEqual([]);
        expect(view?.suggestion).toBeNull();
    });

    it('у всех одна и та же личная норма — в показателе подсказка «сделать одной нормой»', () => {
        const [view] = planNormsNow(
            {
                norms: OVERRIDDEN.map(item =>
                    norm({ ...item, status: 'active', overriddenFrom: null }),
                ),
                acting: [25, 31, 40].map(id =>
                    acting(id, `old-${id}`, 'personal'),
                ),
            },
            [P],
        );

        expect(view?.suggestion).toEqual({
            count: 3,
            value: 30,
            unit: 'month',
        });
    });
});

describe('кнопка «Одна норма для всех»', () => {
    it('с правом и с сервером, который присылает «что действует сейчас»; прежний сервер — нет', () => {
        expect(canApplyCommonNorm({ acting: [] }, true)).toBe(true);
        expect(canApplyCommonNorm({}, true)).toBe(false);
        expect(canApplyCommonNorm({ acting: [] }, false)).toBe(false);
        expect(canApplyCommonNorm(null, true)).toBe(false);
    });
});

describe('подписи', () => {
    it('«всегда» или «с 17.12.2026»', () => {
        expect(normSinceShort(norm({}))).toBe('всегда');
        expect(normSinceShort(COMMON)).toBe('с 17.12.2026');
    });

    it('без нормы — первые пять имён и «и ещё N сотрудников»', () => {
        expect(withoutNormText(['Анна', 'Борис'])).toBe('Без нормы: Анна, Борис');
        expect(withoutNormText(['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж'])).toBe(
            'Без нормы: А, Б, В, Г, Д и ещё 2 сотрудника',
        );
    });

    it('получат план — дата и первые пять имён', () => {
        expect(newPlanText('01.12.2026', ['Анна'])).toBe(
            'Получат план с 01.12.2026: Анна',
        );
        expect(
            newPlanText('01.12.2026', ['А', 'Б', 'В', 'Г', 'Д', 'Е']),
        ).toBe('Получат план с 01.12.2026: А, Б, В, Г, Д и ещё 1 сотрудник');
    });
});
