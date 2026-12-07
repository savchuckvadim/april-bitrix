import { describe, expect, it } from 'vitest';
import type { CallPageGoalCriterionDto } from '@/modules/entities/call-page';
import {
    goalCausesMode,
    goalCriteriaKey,
    goalCriterionMark,
    goalFailureLabel,
    goalLevelCount,
    goalLevelPill,
    goalLevelStatus,
    goalLevelTexts,
    goalNeutralNote,
    openGoalLevelCode,
} from '../call-goal';
import { criterion, failure, goal, maxLevel, minLevel } from './call-goal.fixtures';

/*
 * Карточка цели: плашки уровней, тексты, прокол, отметки критериев. Числа —
 * только настоящие: выключил портал «число в итоге» — плашка без «N из M».
 */

describe('goalLevelPill — плашка уровня рядом с заголовком цели', () => {
    it('с числами — «Цель-минимум: не достигнута · 4 из 6», красная', () => {
        expect(goalLevelPill(minLevel())).toEqual({
            tone: 'destructive',
            text: 'Цель-минимум: не достигнута · 4 из 6',
        });
    });

    it('числа выключены — без «N из M», «null» не печатается', () => {
        const pill = goalLevelPill(minLevel({ met: null, total: null }));
        expect(pill.text).toBe('Цель-минимум: не достигнута');
    });

    it('достигнута — зелёная, не определить — нейтральная', () => {
        expect(goalLevelPill(minLevel({ tone: 'good', statusTitle: 'достигнута' })).tone).toBe(
            'success',
        );
        expect(
            goalLevelPill(minLevel({ tone: 'neutral', statusTitle: 'не определить' })).tone,
        ).toBe('neutral');
    });

    it('незнакомая окраска — нейтральная', () => {
        const level = { ...minLevel(), tone: 'warn' } as unknown as ReturnType<typeof minLevel>;
        expect(goalLevelPill(level).tone).toBe('neutral');
    });

    it('нет слов состояния — только название уровня и числа', () => {
        expect(goalLevelPill(minLevel({ statusTitle: '' })).text).toBe('Цель-минимум: 4 из 6');
        expect(goalLevelPill(minLevel({ statusTitle: '', met: null, total: null })).text).toBe(
            'Цель-минимум',
        );
    });
});

describe('goalLevelStatus / goalLevelCount — состояние уровня в критериях', () => {
    it('«не достигнута · 2 из 4»', () => {
        expect(goalLevelStatus(maxLevel()).text).toBe('не достигнута · 2 из 4');
    });

    it('0 из 0 — тоже число', () => {
        expect(goalLevelCount({ met: 0, total: 0 })).toBe('0 из 0');
    });

    it.each([
        [null, 6],
        [4, null],
        [Number.NaN, 6],
    ])('выполнено %s из %s — числа нет', (met, total) => {
        expect(goalLevelCount({ met, total })).toBeNull();
    });
});

describe('goalLevelTexts — уровни словами клиента', () => {
    it('по тексту на уровень, в порядке уровней', () => {
        expect(goalLevelTexts(goal()).map(item => item.title)).toEqual([
            'Цель-максимум',
            'Цель-минимум',
        ]);
    });

    it('уровень без текста или с пробелами — не показывается', () => {
        const value = goal({ levels: [maxLevel({ text: null }), minLevel({ text: '  ' })] });
        expect(goalLevelTexts(value)).toEqual([]);
    });
});

describe('openGoalLevelCode — какой уровень критериев раскрыт сразу', () => {
    it('уровень главного прокола', () => {
        expect(openGoalLevelCode(goal())).toBe('min');
    });

    it('прокола нет — первый уровень', () => {
        expect(openGoalLevelCode(goal({ mainFailure: null }))).toBe('max');
    });

    it('уровень прокола не нашёлся — первый уровень', () => {
        expect(openGoalLevelCode(goal({ mainFailure: failure({ levelCode: 'mid' }) }))).toBe(
            'max',
        );
    });

    it('уровень один — он и раскрыт', () => {
        expect(openGoalLevelCode(goal({ levels: [minLevel()] }))).toBe('min');
    });

    it('уровней нет — ничего', () => {
        expect(openGoalLevelCode(goal({ levels: [], mainFailure: null }))).toBeNull();
    });
});

describe('goalFailureLabel — подпись главного прокола', () => {
    it('два уровня — с названием уровня', () => {
        expect(goalFailureLabel(goal())).toBe('Главный прокол · Цель-минимум');
    });

    it('уровень один — просто «Главный прокол»', () => {
        expect(goalFailureLabel(goal({ levels: [minLevel()] }))).toBe('Главный прокол');
    });
});

describe('goalCausesMode — что под главным проколом', () => {
    it('причины есть — список', () => {
        expect(goalCausesMode(failure())).toBe('causes');
    });

    it('обстоятельства клиента — спокойная строка вместо списка', () => {
        expect(goalCausesMode(failure({ causes: [], circumstances: true }))).toBe(
            'circumstances',
        );
    });

    it('причин нет и это не обстоятельства — ничего (критерий сам действие менеджера)', () => {
        expect(goalCausesMode(failure({ causes: [], circumstances: false }))).toBe('none');
    });
});

describe('goalCriterionMark — отметка критерия', () => {
    it('по окраске: ✓ выполнен, ✕ не выполнен, ? не определить', () => {
        expect(goalCriterionMark(criterion())).toEqual({
            symbol: '✓',
            tone: 'success',
            label: 'выполнен',
        });
        expect(goalCriterionMark(criterion({ tone: 'bad', met: false })).label).toBe(
            'не выполнен',
        );
        expect(goalCriterionMark(criterion({ tone: 'neutral', met: null })).symbol).toBe('?');
    });

    it('окраска незнакомая — по «выполнен»', () => {
        const raw = (met: boolean | null) =>
            ({ ...criterion(), tone: 'warn', met }) as unknown as CallPageGoalCriterionDto;
        expect(goalCriterionMark(raw(true)).symbol).toBe('✓');
        expect(goalCriterionMark(raw(false)).symbol).toBe('✕');
        expect(goalCriterionMark(raw(null)).symbol).toBe('?');
    });

    it('без вердикта (спорный, неприменимый, не оценённый) — нейтральное «не определить», без «спорно»', () => {
        const mark = goalCriterionMark(criterion({ tone: 'neutral', met: null }));
        // Тон — как у плашки уровня «не определить»: одинаковый по всей раскладке.
        expect(mark).toEqual({ symbol: '?', tone: 'neutral', label: 'не определить' });
        expect(mark.label).not.toMatch(/спорн/i);
    });
});

describe('goalNeutralNote — строка под заголовком цели', () => {
    const neutral = 'Цель не определена: не все критерии удалось оценить';

    it('цель не определена — строка с сервера', () => {
        expect(goalNeutralNote(goal({ tone: 'neutral', statusTitle: neutral }))).toBe(neutral);
    });

    it.each(['good', 'warn', 'bad'] as const)('окраска %s — строки нет', tone => {
        expect(goalNeutralNote(goal({ tone, statusTitle: 'Цель не достигнута' }))).toBeNull();
    });

    it('пустая строка с сервера — строки нет', () => {
        expect(goalNeutralNote(goal({ tone: 'neutral', statusTitle: ' ' }))).toBeNull();
    });
});

describe('goalCriteriaKey — когда блок критериев собирается заново', () => {
    it('та же цель — тот же ключ', () => {
        expect(goalCriteriaKey(goal())).toBe(goalCriteriaKey(goal()));
    });

    it('другой уровень прокола или другие уровни — другой ключ', () => {
        const base = goalCriteriaKey(goal());
        expect(goalCriteriaKey(goal({ mainFailure: null }))).not.toBe(base);
        expect(goalCriteriaKey(goal({ levels: [minLevel()] }))).not.toBe(base);
    });
});
