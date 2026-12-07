/**
 * Карточка цели: плашки уровней, тексты уровней, главный прокол, отметки
 * критериев, какой уровень раскрыт сразу. Числа печатаются только
 * настоящие: выключил портал «число в итоге» — плашка без «N из M».
 * Чистые функции.
 */
import type { StatusTone } from '@workspace/april-ui/tones';
import {
    CALL_PAGE_BADGE_TONE,
    isCallPageCheckpointTone,
    type CallPageCheckpointTone,
    type CallPageGoalCriterionDto,
    type CallPageGoalDto,
    type CallPageGoalFailureDto,
    type CallPageGoalLevelDto,
} from '@/modules/entities/call-page';
import { CALL_GOAL_LAYOUT_TEXT } from './call-goal-layout.texts';
import { isNumber, textOrNull } from './call-page-values';

const T = CALL_GOAL_LAYOUT_TEXT.goal;

/** Плашка: цвет и слова. */
export interface CallGoalPill {
    tone: StatusTone;
    text: string;
}

type LevelStatusFields = Pick<CallPageGoalLevelDto, 'tone' | 'statusTitle' | 'met' | 'total'>;

const levelTone = (tone: unknown): StatusTone =>
    isCallPageCheckpointTone(tone) ? CALL_PAGE_BADGE_TONE[tone] : 'neutral';

/** «4 из 6»; число выключено видом разбора портала — null. */
export const goalLevelCount = (level: Pick<CallPageGoalLevelDto, 'met' | 'total'>): string | null =>
    isNumber(level.met) && isNumber(level.total) ? T.count(level.met, level.total) : null;

/** Состояние уровня: «не достигнута · 4 из 6», без чисел — «не достигнута». */
export const goalLevelStatus = (level: LevelStatusFields): CallGoalPill => ({
    tone: levelTone(level.tone),
    text: [textOrNull(level.statusTitle), goalLevelCount(level)]
        .filter((part): part is string => part !== null)
        .join(' · '),
});

/** Плашка уровня рядом с заголовком цели: «Цель-минимум: не достигнута · 4 из 6». */
export const goalLevelPill = (level: LevelStatusFields & Pick<CallPageGoalLevelDto, 'title'>): CallGoalPill => {
    const status = goalLevelStatus(level);
    return { tone: status.tone, text: status.text ? `${level.title}: ${status.text}` : level.title };
};

/** Уровень, описанный словами клиента. */
export interface CallGoalLevelText {
    code: string;
    title: string;
    text: string;
}

/** Тексты уровней — только у тех, где текст есть. */
export const goalLevelTexts = (goal: Pick<CallPageGoalDto, 'levels'>): CallGoalLevelText[] =>
    goal.levels.flatMap(level => {
        const text = textOrNull(level.text);
        return text === null ? [] : [{ code: level.code, title: level.title, text }];
    });

/**
 * Какой уровень в критериях раскрыт сразу: тот, к которому относится
 * главный прокол; прокола нет (или уровень не нашёлся) — первый.
 */
export function openGoalLevelCode(goal: Pick<CallPageGoalDto, 'levels' | 'mainFailure'>): string | null {
    const failureLevel = goal.mainFailure?.levelCode;
    if (failureLevel !== undefined && goal.levels.some(level => level.code === failureLevel)) {
        return failureLevel;
    }
    return goal.levels[0]?.code ?? null;
}

/**
 * Ключ блока критериев: другая цель или другой уровень прокола — блок
 * собирается заново и раскрывает нужный уровень (начальное раскрытие
 * берётся один раз).
 */
export const goalCriteriaKey = (goal: Pick<CallPageGoalDto, 'levels' | 'mainFailure'>): string =>
    [...goal.levels.map(level => level.code), openGoalLevelCode(goal) ?? ''].join('|');

/**
 * Строка под заголовком цели — только когда цель не определена (окраска
 * «нейтрально»): «Цель не определена: не все критерии удалось оценить». При
 * остальных окрасках состояние видно по плашкам уровней — строки нет.
 */
export const goalNeutralNote = (goal: Pick<CallPageGoalDto, 'tone' | 'statusTitle'>): string | null =>
    goal.tone === 'neutral' ? textOrNull(goal.statusTitle) : null;

/** Подпись прокола; у цели из нескольких уровней — с уровнем: «Главный прокол · Цель-минимум». */
export function goalFailureLabel(goal: Pick<CallPageGoalDto, 'levels' | 'mainFailure'>): string {
    const levelTitle = textOrNull(goal.mainFailure?.levelTitle);
    return goal.levels.length > 1 && levelTitle !== null ? `${T.mainFailure} · ${levelTitle}` : T.mainFailure;
}

/**
 * Что рисовать под главным проколом: причины; строку «по обстоятельствам
 * клиента» (флаг сервера); или ничего — критерий сам действие менеджера.
 */
export type CallGoalCausesMode = 'causes' | 'circumstances' | 'none';

export function goalCausesMode(
    failure: Pick<CallPageGoalFailureDto, 'causes' | 'circumstances'>,
): CallGoalCausesMode {
    if (failure.circumstances === true) return 'circumstances';
    return Array.isArray(failure.causes) && failure.causes.length > 0 ? 'causes' : 'none';
}

/** Отметка критерия: знак, цвет и те же слова для тех, кто не различает цвет. */
export interface CallGoalCriterionMark {
    symbol: string;
    tone: StatusTone;
    label: string;
}

/**
 * Цвета — те же, что у плашек уровней и статусов пунктов методики
 * (CALL_PAGE_BADGE_TONE): «не определить» везде одного тона.
 */
const CRITERION_MARK: Readonly<Record<CallPageCheckpointTone, CallGoalCriterionMark>> = {
    good: { symbol: '✓', tone: CALL_PAGE_BADGE_TONE.good, label: T.criterion.good },
    bad: { symbol: '✕', tone: CALL_PAGE_BADGE_TONE.bad, label: T.criterion.bad },
    neutral: { symbol: '?', tone: CALL_PAGE_BADGE_TONE.neutral, label: T.criterion.neutral },
};

const toneByMet = (met: boolean | null): CallPageCheckpointTone => {
    if (met === true) return 'good';
    return met === false ? 'bad' : 'neutral';
};

/** Отметка критерия по окраске с сервера; окраска незнакомая — по «выполнен». */
export const goalCriterionMark = (
    criterion: Pick<CallPageGoalCriterionDto, 'tone' | 'met'>,
): CallGoalCriterionMark =>
    CRITERION_MARK[isCallPageCheckpointTone(criterion.tone) ? criterion.tone : toneByMet(criterion.met)];
