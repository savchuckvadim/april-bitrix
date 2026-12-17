import { describe, expect, it } from 'vitest';
import type {
    PlanNorm,
    PlanNormActing,
} from '../../model/plans-by-day.types';
import { commonNormSuggestion } from '../plan-common-norm-suggest.util';

/*
 * Подсказка «У всех N сотрудников 30 в месяц — сделать одной нормой для
 * всех?»: только когда у ВСЕХ сотрудников из acting по показателю
 * действует своя личная норма с одним значением и сроком.
 */

const P = 'presentations_done';

const norm = (userId: number, patch: Partial<PlanNorm> = {}): PlanNorm => ({
    id: `n${userId}`,
    userId,
    code: P,
    periodUnit: 'month',
    value: 30,
    validFrom: '2000-01-01',
    status: 'active',
    createdBy: null,
    createdAt: null,
    ...patch,
});

const personal = (userId: number, code = P): PlanNormActing => ({
    userId,
    code,
    normId: `n${userId}`,
    source: 'personal',
});

const USERS = [25, 31, 40];
const NORMS = USERS.map(userId => norm(userId));
const ACTING = USERS.map(userId => personal(userId));

describe('подсказка «сделать одной нормой для всех»', () => {
    it('у всех троих «30 в месяц» — сколько, значение и срок', () => {
        expect(
            commonNormSuggestion({ norms: NORMS, acting: ACTING }, P),
        ).toEqual({ count: 3, value: 30, unit: 'month' });
    });

    it('хоть у одного другое значение или срок — нет', () => {
        expect(
            commonNormSuggestion(
                { norms: [...NORMS.slice(0, 2), norm(40, { value: 20 })], acting: ACTING },
                P,
            ),
        ).toBeNull();
        expect(
            commonNormSuggestion(
                {
                    norms: [
                        ...NORMS.slice(0, 2),
                        norm(40, { periodUnit: 'day' }),
                    ],
                    acting: ACTING,
                },
                P,
            ),
        ).toBeNull();
    });

    it('у кого-то общая или нормы нет — нет', () => {
        const withCommon: PlanNormActing[] = [
            ...ACTING.slice(0, 2),
            { userId: 40, code: P, normId: 'common', source: 'common' },
        ];
        const withNone: PlanNormActing[] = [
            ...ACTING.slice(0, 2),
            { userId: 40, code: P, normId: null, source: 'none' },
        ];

        expect(
            commonNormSuggestion({ norms: NORMS, acting: withCommon }, P),
        ).toBeNull();
        expect(
            commonNormSuggestion({ norms: NORMS, acting: withNone }, P),
        ).toBeNull();
    });

    it('один сотрудник, другой показатель или прежний сервер без acting — нет', () => {
        expect(
            commonNormSuggestion(
                { norms: NORMS, acting: [personal(25)] },
                P,
            ),
        ).toBeNull();
        expect(
            commonNormSuggestion({ norms: NORMS, acting: ACTING }, 'calls_done'),
        ).toBeNull();
        expect(commonNormSuggestion({ norms: NORMS }, P)).toBeNull();
    });
});
