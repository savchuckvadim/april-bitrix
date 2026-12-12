/**
 * Подгрузка списка задач за числом страницами подряд: ручка отдаёт не больше
 * 100 строк за раз, а экран ищет и листает по всему списку. Страницы идут
 * по одной (бэк читает их из той же партиции дня), после каждой — колбэк с
 * накопленным, чтобы экран показывал строки сразу. Чистая функция:
 * транспорт приходит параметром.
 */
import type {
    DigestTaskRow,
    DigestTasksListRequest,
    DigestTasksListResponse,
} from '../model';

/** Строк на запрос — максимум ручки. */
export const DIGEST_TASK_PAGE_SIZE = 100;

/** Больше строк не подгружаем: экран честно пишет, что показана часть. */
export const DIGEST_TASK_ROWS_CAP = 3_000;

export type DigestTasksListFn = (
    dto: DigestTasksListRequest,
) => Promise<DigestTasksListResponse>;

export interface DigestTaskPagesState {
    rows: DigestTaskRow[];
    /** Всего задач за числом по ответу бэка. */
    total: number;
    /** Подгружено всё (или упёрлись в предел). */
    done: boolean;
    /** Строк больше предела — показана часть. */
    capped: boolean;
    /** Последняя страница ответа — моменты подсчёта и признак обрезки. */
    last: DigestTasksListResponse | null;
}

export interface DigestTaskPagesOptions {
    pageSize?: number;
    maxRows?: number;
    /** Накопленное после каждой страницы. */
    onProgress?: (state: DigestTaskPagesState) => void;
    /** Экран закрыт или запрос сменился — дальше не грузим. */
    isCancelled?: () => boolean;
}

/** Все страницы списка (до предела); ошибка запроса пробрасывается. */
export const loadDigestTaskPages = async (
    list: DigestTasksListFn,
    request: Omit<DigestTasksListRequest, 'page' | 'pageSize'>,
    options: DigestTaskPagesOptions = {},
): Promise<DigestTaskPagesState> => {
    const pageSize = options.pageSize ?? DIGEST_TASK_PAGE_SIZE;
    const maxRows = options.maxRows ?? DIGEST_TASK_ROWS_CAP;
    let state: DigestTaskPagesState = {
        rows: [],
        total: 0,
        done: false,
        capped: false,
        last: null,
    };
    for (let page = 1; ; page += 1) {
        if (options.isCancelled?.()) return state;
        const response = await list({ ...request, page, pageSize });
        const rows = [...state.rows, ...response.rows];
        const reachedEnd = response.rows.length < pageSize || rows.length >= response.total;
        const capped = !reachedEnd && rows.length >= maxRows;
        state = {
            rows,
            total: response.total,
            done: reachedEnd || capped,
            capped,
            last: response,
        };
        if (options.isCancelled?.()) return state;
        options.onProgress?.(state);
        if (state.done) return state;
    }
};
