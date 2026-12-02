/**
 * Что показать в карточках страницы звонка: сводка оценок, оценка раздела,
 * «Суть и оценка», сводка методики, статус пункта методики. Числа печатаются
 * только настоящие — пустая оценка не превращается в «null из 10», а
 * карточка, в которой после скрытия ничего не осталось, не рисуется.
 * Чистые функции; страница уже приведена к виду разбора (call-page-shape).
 */
import type { StatusTone } from '@workspace/april-ui/tones';
import {
    CALL_PAGE_BADGE_TONE,
    CALL_PAGE_CHECKPOINT_TONES,
    formatScore,
    scoreCells,
    type CallPageCheckpointDto,
    type CallPageCheckpointTone,
    type CallPageDto,
    type CallPageMethodologyDto,
    type CallPageScoreCell,
} from '@/modules/entities/call-page';
import type { CallView } from '@/modules/entities/call-view';
import { CALL_PAGE_CARDS_TEXT as T } from './call-page-cards.texts';

const isNumber = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);

const textOrNull = (value: string | null | undefined): string | null =>
    typeof value === 'string' && value.trim() !== '' ? value : null;

/**
 * Сводка оценок разделов под шапкой. Оценки скрыты — сводки нет; иначе —
 * разделы, к которым можно прокрутить (оценка звонка — в шапке).
 */
export const scoreStripCells = (
    data: Pick<CallPageDto, 'score' | 'sections'>,
    view: Pick<CallView, 'hideScores'>,
): CallPageScoreCell[] =>
    view.hideScores
        ? []
        : scoreCells(data.score.score, data.sections).filter(cell => cell.anchorId !== null);

/** Оценка раздела «6 из 10»; оценки нет — null (бейдж не рисуется). */
export const sectionScoreLabel = (score: number | null | undefined): string | null =>
    isNumber(score) ? T.sectionScore(formatScore(score)) : null;

/** Карточка «Суть и оценка» — только то, что есть. */
export interface CallSummaryView {
    title: string;
    incompleteNote: string | null;
    summary: string | null;
    explanation: string | null;
    /** «Взвешенная оценка — 58 из 100», «Соответствие скрипту — 70 %». */
    numbers: string[];
    recommendations: string[];
    coaching: string | null;
}

export function callSummaryView(
    data: Pick<CallPageDto, 'score' | 'summary' | 'recommendations' | 'employeeRecommendations'>,
    view: Pick<CallView, 'hideScores'>,
): CallSummaryView {
    const { score } = data;
    const numbers = [
        isNumber(score.weightedScore) ? T.summary.weighted(score.weightedScore) : null,
        isNumber(score.scriptCompliance) ? T.summary.script(score.scriptCompliance) : null,
    ].filter((item): item is string => item !== null);
    return {
        title: view.hideScores ? T.summary.title : T.summary.titleWithScore,
        incompleteNote: textOrNull(score.incompleteNote),
        summary: textOrNull(data.summary),
        explanation: textOrNull(score.explanation),
        numbers,
        recommendations: data.recommendations.filter(item => textOrNull(item) !== null),
        coaching: textOrNull(data.employeeRecommendations),
    };
}

/** В карточке «Суть и оценка» нечего показать — карточки нет. */
export const isCallSummaryEmpty = (summary: CallSummaryView): boolean =>
    summary.incompleteNote === null &&
    summary.summary === null &&
    summary.explanation === null &&
    summary.numbers.length === 0 &&
    summary.recommendations.length === 0 &&
    summary.coaching === null;

/** «Выполнено пунктов: 7 из 11»; число в сводке выключено (null) — нет строки. */
export const methodologySummary = (
    methodology: Pick<CallPageMethodologyDto, 'checkpointsDone' | 'checkpointsTotal'>,
): string | null =>
    isNumber(methodology.checkpointsDone) && isNumber(methodology.checkpointsTotal)
        ? T.methodologyDone(methodology.checkpointsDone, methodology.checkpointsTotal)
        : null;

/** В проверке по методике есть что показать: пункты, сводка или связки. */
export const hasMethodologyContent = (methodology: CallPageMethodologyDto): boolean =>
    methodology.checkpoints.length > 0 ||
    methodologySummary(methodology) !== null ||
    textOrNull(methodology.spiralsNote) !== null;

/** Окраска пункта по статусу — как было до окраски с сервера. */
const STATUS_TONE: Readonly<Record<string, StatusTone>> = {
    done: 'success',
    missed: 'destructive',
    not_applicable: 'muted',
};

const STATUS_TITLE: Readonly<Record<string, string>> = T.checkpointStatus;

const own = <V>(map: Readonly<Record<string, V>>, key: string): V | null =>
    Object.hasOwn(map, key) ? (map[key] ?? null) : null;

const isCheckpointTone = (value: unknown): value is CallPageCheckpointTone =>
    typeof value === 'string' &&
    (CALL_PAGE_CHECKPOINT_TONES as readonly string[]).includes(value);

/** Статус «к этому звонку не относится» — бейдж приглушён. */
const NOT_APPLICABLE = 'not_applicable';

/**
 * Цвет бейджа пункта: окраска с сервера «хорошо» / «плохо» главнее статуса;
 * «нейтрально» у пункта, который к звонку не относится, — приглушённо, как
 * раньше (иначе бейдж потемнел бы на всех порталах), у остальных —
 * нейтрально. Окраски нет или она незнакомая — по статусу, как раньше.
 */
function checkpointTone(
    checkpoint: Pick<CallPageCheckpointDto, 'status' | 'tone'>,
): StatusTone {
    const byStatus = own(STATUS_TONE, checkpoint.status) ?? 'neutral';
    if (!isCheckpointTone(checkpoint.tone)) return byStatus;
    if (checkpoint.tone !== 'neutral') return CALL_PAGE_BADGE_TONE[checkpoint.tone];
    return checkpoint.status === NOT_APPLICABLE ? byStatus : CALL_PAGE_BADGE_TONE.neutral;
}

/**
 * Бейдж статуса пункта методики: цвет — checkpointTone; подпись — статус
 * словами с сервера, а без неё — свои слова по статусу.
 */
export function checkpointBadge(
    checkpoint: Pick<CallPageCheckpointDto, 'status' | 'statusTitle' | 'tone'>,
): { tone: StatusTone; title: string } {
    const tone = checkpointTone(checkpoint);
    const title =
        textOrNull(checkpoint.statusTitle) ?? own(STATUS_TITLE, checkpoint.status) ?? '';
    return { tone, title };
}
