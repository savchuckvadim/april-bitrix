/**
 * Страница звонка по виду разбора портала. Скрытое убирает сервер; здесь то
 * же правило ещё раз, чтобы скрытое не показалось, даже если сервер что-то
 * пропустил, и чтобы после скрытия не оставалось разделов с одним
 * названием. Вида нет или ничего не скрыто — карточка как раньше, без
 * изменений. Чистые функции.
 */
import type {
    CallPageDto,
    CallPageFactDto,
    CallPageGoalDto,
    CallPageMethodologyDto,
    CallPageScoreDto,
    CallPageSectionDto,
} from '@/modules/entities/call-page';
import type { CallView } from '@/modules/entities/call-view';

const hasText = (value: string | null | undefined): boolean =>
    typeof value === 'string' && value.trim() !== '';

/** У раздела есть что показать, кроме названия: оценка, разбор или совет. */
export const hasSectionContent = (section: CallPageSectionDto): boolean =>
    section.score !== null ||
    [section.analysis, section.asWas, section.weaknesses, section.advice].some(hasText) ||
    section.alternatives.length > 0;

/**
 * Вид разбора убирает что-то из разделов: оценки или советы. Только тогда
 * разделы, оставшиеся с одним названием, не показываются — без вида они
 * рисуются как раньше.
 */
const stripsSections = (view: CallView): boolean =>
    view.hideScores || !view.recommendationsShown;

const shapeScore = (score: CallPageScoreDto, view: CallView): CallPageScoreDto => ({
    ...score,
    ...(view.hideScores && {
        score: null,
        weightedScore: null,
        scriptCompliance: null,
        explanation: null,
    }),
    ...(!view.recommendationsShown && { coachingTitle: null }),
});

const shapeSection = (section: CallPageSectionDto, view: CallView): CallPageSectionDto => ({
    ...section,
    ...(view.hideScores && { score: null }),
    ...(!view.recommendationsShown && { advice: null, alternatives: [] }),
});

/**
 * Разделы к показу: без общего разбора — ни одного; оценки или советы
 * скрыты — без них, а опустевшие разделы не показываются; иначе как есть.
 */
export const shapeSections = (
    sections: readonly CallPageSectionDto[],
    view: CallView,
): CallPageSectionDto[] => {
    if (view.hideBase) return [];
    if (!stripsSections(view)) return [...sections];
    return sections.map(section => shapeSection(section, view)).filter(hasSectionContent);
};

/** Блок цели без чисел уровней («N из M»). */
const goalWithoutCounts = (goal: CallPageGoalDto): CallPageGoalDto => ({
    ...goal,
    levels: Array.isArray(goal.levels)
        ? goal.levels.map(level => ({ ...level, met: null, total: null }))
        : goal.levels,
});

const shapeMethodology = (
    methodology: CallPageMethodologyDto | null,
    view: CallView,
): CallPageMethodologyDto | null =>
    methodology === null || view.summaryNumber
        ? methodology
        : {
              ...methodology,
              checkpointsDone: null,
              checkpointsTotal: null,
              spiralsNote: null,
              ...(methodology.goal && { goal: goalWithoutCounts(methodology.goal) }),
          };

/**
 * Строки итогов, которые по сути — оценка менеджера словами («Речь
 * менеджера»: «сумбурность… около 75 %»). Кода у строки итогов в ответе
 * нет — только подпись, поэтому узнаём по точной подписи сервера
 * (call-page-facts.presenter.ts бэка). Появится код строки — сравнивать по
 * нему.
 */
export const CALL_PAGE_SCORING_FACT_LABELS: readonly string[] = ['Речь менеджера'];

/** Оценки скрыты — без оценочных строк итогов; иначе как есть. */
export const shapeFacts = (
    facts: readonly CallPageFactDto[],
    view: Pick<CallView, 'hideScores'>,
): CallPageFactDto[] =>
    view.hideScores
        ? facts.filter(fact => !CALL_PAGE_SCORING_FACT_LABELS.includes(fact.label.trim()))
        : [...facts];

/**
 * Карточка звонка для показа: без оценок (и оценочных строк итогов),
 * рекомендаций, общего разбора, чисел сводки методики и чисел уровней цели
 * — по виду разбора. Остальные строки итогов и места в разговоре сервер уже
 * отобрал (чек-листы, балл продвижения сделки).
 */
export function shapeCallPage(data: CallPageDto, view: CallView): CallPageDto {
    return {
        ...data,
        score: shapeScore(data.score, view),
        facts: shapeFacts(data.facts, view),
        recommendations: view.recommendationsShown ? data.recommendations : [],
        employeeRecommendations: view.recommendationsShown
            ? data.employeeRecommendations
            : null,
        sections: shapeSections(data.sections, view),
        methodology: shapeMethodology(data.methodology, view),
    };
}
