import { describe, expect, it } from 'vitest';
import type { PlanNorm } from '../../model/plans-by-day.types';
import {
    groupPlanNorms,
    normSinceText,
    normStatusText,
} from '../plan-norms-view.util';
import { PLAN_NORM_STATUS_LABELS } from '../plans-by-day.texts';

/*
 * Личная версия нормы, которую сегодня перекрывает общая норма показателя
 * (сервер: status = overridden, overriddenFrom — дата начала общей): в
 * группе — отдельно от действующей, подпись — «перекрыта общей нормой с
 * ДД.ММ.ГГГГ», а не «действует».
 */

const norm = (patch: Partial<PlanNorm>): PlanNorm => ({
    id: 'id',
    userId: 25,
    code: 'presentations_done',
    periodUnit: 'month',
    value: 30,
    validFrom: '2000-01-01',
    status: 'active',
    createdBy: null,
    createdAt: null,
    ...patch,
});

const OVERRIDDEN = norm({
    id: 'mine',
    status: 'overridden',
    overriddenFrom: '2026-12-17',
});

describe('норма, перекрытая общей', () => {
    it('в группе — перекрытая версия, действующей нет', () => {
        const [group] = groupPlanNorms(
            [
                OVERRIDDEN,
                norm({ id: 'next', status: 'future', validFrom: '2027-01-01' }),
            ],
            ['presentations_done'],
        );

        expect(group?.active).toBeNull();
        expect(group?.overridden?.id).toBe('mine');
        expect(group?.next?.id).toBe('next');
    });

    it('подпись состояния — «перекрыта общей нормой с 17.12.2026»; без даты от прежнего сервера — без неё', () => {
        expect(normStatusText(OVERRIDDEN)).toBe(
            'перекрыта общей нормой с 17.12.2026',
        );
        expect(normStatusText(norm({ status: 'overridden' }))).toBe(
            PLAN_NORM_STATUS_LABELS.overridden,
        );
        expect(normStatusText(norm({ status: 'active' }))).toBe('действует');
    });

    it('«Действует с» в строке: перекрытая — подпись о перекрытии, действующая — «всегда» или дата, не началась — «—»', () => {
        expect(normSinceText({ active: null, overridden: OVERRIDDEN })).toBe(
            'перекрыта общей нормой с 17.12.2026',
        );
        expect(normSinceText({ active: norm({}), overridden: null })).toBe(
            'всегда',
        );
        expect(
            normSinceText({
                active: norm({ validFrom: '2026-12-17' }),
                overridden: null,
            }),
        ).toBe('17.12.2026');
        expect(normSinceText({ active: null, overridden: null })).toBe('—');
    });
});
