/**
 * Страница звонка по виду разбора портала. Скрытое убирает сервер; здесь то
 * же правило ещё раз, чтобы скрытое не показалось, даже если сервер что-то
 * пропустил, и чтобы после скрытия не оставалось пустых карточек и разделов
 * с одним названием. Вид «как раньше» (ничего не скрыто) карточку не меняет,
 * кроме разделов без единого слова и оценки. Чистые функции.
 */
import type {
    CallPageDto,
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

/** Разделы к показу: без общего разбора — ни одного; пустые — вон. */
export const shapeSections = (
    sections: readonly CallPageSectionDto[],
    view: CallView,
): CallPageSectionDto[] =>
    view.hideBase
        ? []
        : sections.map(section => shapeSection(section, view)).filter(hasSectionContent);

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
          };

/**
 * Карточка звонка для показа: без оценок, рекомендаций, общего разбора и
 * чисел сводки методики — по виду разбора. Строки итогов и места в
 * разговоре сервер уже отобрал (чек-листы, балл продвижения сделки).
 */
export function shapeCallPage(data: CallPageDto, view: CallView): CallPageDto {
    return {
        ...data,
        score: shapeScore(data.score, view),
        recommendations: view.recommendationsShown ? data.recommendations : [],
        employeeRecommendations: view.recommendationsShown
            ? data.employeeRecommendations
            : null,
        sections: shapeSections(data.sections, view),
        methodology: shapeMethodology(data.methodology, view),
    };
}
