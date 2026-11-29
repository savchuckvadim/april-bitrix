/**
 * Адрес звука записи разговора и разбор параметра `record` в маршруте-
 * посреднике. Чистые функции: маршрут Next остаётся тонким.
 */

/** Имя параметра: порядковый номер записи разговора, с 1. */
export const CALL_AUDIO_RECORD_PARAM = 'record';

/** Номер записи — целое от 1; длиннее девяти цифр — заведомо не номер. */
const RECORD_NUMBER = /^\d{1,9}$/;

/**
 * Адрес звука записи с порядковым номером `order`:
 * `/api/call/<ссылка>/audio?record=2`. Адрес уже с параметрами — через `&`.
 */
export const recordAudioSrc = (audioSrc: string, order: number): string =>
    `${audioSrc}${audioSrc.includes('?') ? '&' : '?'}${CALL_AUDIO_RECORD_PARAM}=${order}`;

/**
 * Номер записи из адреса запроса, который можно переслать бэкенду: ровно один
 * параметр `record`, целое число от 1. Нет параметра, два параметра, 0,
 * «abc», «1.5», «-1», «1e2» — null: бэкенду ничего не пересылаем и получаем
 * звук, как раньше.
 */
export function audioRecordParam(searchParams: URLSearchParams): number | null {
    const values = searchParams.getAll(CALL_AUDIO_RECORD_PARAM);
    const [value] = values;
    if (values.length !== 1 || value === undefined || !RECORD_NUMBER.test(value)) {
        return null;
    }
    const order = Number(value);
    return order >= 1 ? order : null;
}

/** Хвост адреса бэкенда для звука: `?record=2` или пусто. */
export const audioRecordQuery = (order: number | null): string =>
    order === null ? '' : `?${CALL_AUDIO_RECORD_PARAM}=${order}`;
