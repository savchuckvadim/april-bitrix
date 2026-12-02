/**
 * Список разборов при скрытых видом разбора оценках: нет колонки оценки,
 * отбора по оценке и порядка по оценке. Сервер их уже не применяет; здесь —
 * решение, прятать ли их в интерфейсе, и правка фильтров из старого адреса.
 * Чистые функции.
 */
import { resolveCallView } from '@/modules/entities/call-view';
import {
    CALLS_LIST_SCORE_SORTS,
    type CallsListQuery,
    type CallsListResponse,
    type CallsListSort,
} from '../model/types';
import type { CallsListPatch } from './calls-list-query';
import { CALLS_LIST_TEXT } from './calls-list.texts';

/**
 * Подсказка к пометке несогласия в строке: при скрытых оценках — о разборе
 * AI, иначе прежняя, об оценке.
 */
export const callsListDisagreeTitle = (hideScores: boolean): string =>
    hideScores
        ? CALLS_LIST_TEXT.reviews.disagreeTitleNoScores
        : CALLS_LIST_TEXT.reviews.disagreeTitle;

/** Порядок вместо порядка по оценке — как у сервера: сначала новые. */
export const CALLS_LIST_SCORELESS_SORT: CallsListSort = 'date_desc';

export const isCallsListScoreSort = (sort: CallsListSort): boolean =>
    (CALLS_LIST_SCORE_SORTS as readonly string[]).includes(sort);

/**
 * Оценки скрыты видом разбора портала. Ответа ещё нет или старый сервер
 * поля `view` не прислал — не скрыты, как раньше.
 */
export const callsListHidesScores = (
    data: Pick<CallsListResponse, 'view'> | null | undefined,
): boolean => (data ? resolveCallView(data.view).hideScores : false);

/**
 * Правка фильтров, когда оценки скрыты, а в адресе остались границы оценки
 * или порядок по оценке (старая ссылка, закладка): границы снимаются,
 * порядок — «сначала новые». Страница остаётся та же: сервер эти фильтры и
 * так не применял. Править нечего — null.
 */
export function callsListScorelessPatch(query: CallsListQuery): CallsListPatch | null {
    const scoreSort = isCallsListScoreSort(query.sort);
    if (query.scoreMin === null && query.scoreMax === null && !scoreSort) return null;
    return {
        scoreMin: null,
        scoreMax: null,
        sort: scoreSort ? CALLS_LIST_SCORELESS_SORT : query.sort,
        page: query.page,
    };
}
