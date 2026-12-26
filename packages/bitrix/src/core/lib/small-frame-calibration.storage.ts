/**
 * Калибровка вкладки карточки и счётчик сбоев выравнивания в localStorage.
 * Хранилище во фрейме бывает закрыто (запрет сторонних данных в браузере):
 * тогда калибровка живёт до перезагрузки страницы, каждое новое открытие
 * начинается с пробы, а сбои подряд не копятся.
 */
import {
    parseSmallFrameCalibration,
    parseSmallFrameFailures,
    smallFrameFailuresKey,
    type SmallFrameCalibration,
    type SmallFrameFailures,
} from './small-frame-align.util';

/**
 * Выключатель выравнивания в одном браузере, без выкладки: в консоли фрейма
 * `localStorage.setItem('april:small-frame:align', 'off')` и перезагрузка.
 */
export const SMALL_FRAME_ALIGN_SWITCH_KEY = 'april:small-frame:align';

const storage = (): Storage | null => {
    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        return null;
    }
};

const readItem = (key: string): string | null => {
    try {
        return storage()?.getItem(key) ?? null;
    } catch {
        return null;
    }
};

const writeItem = (key: string, value: string): void => {
    try {
        storage()?.setItem(key, value);
    } catch {
        // хранилище закрыто или переполнено: запись остаётся в памяти страницы
    }
};

const removeItem = (key: string): void => {
    try {
        storage()?.removeItem(key);
    } catch {
        // хранилище закрыто: удалять нечего
    }
};

export const readSmallFrameCalibration = (key: string): SmallFrameCalibration | null =>
    parseSmallFrameCalibration(readItem(key));

export const writeSmallFrameCalibration = (
    key: string,
    calibration: SmallFrameCalibration,
): void => writeItem(key, JSON.stringify(calibration));

export const removeSmallFrameCalibration = (key: string): void => removeItem(key);

/** Сбои подряд по ключу калибровки (портал и вид вкладки). */
export const readSmallFrameFailures = (key: string): SmallFrameFailures | null =>
    parseSmallFrameFailures(readItem(smallFrameFailuresKey(key)));

export const writeSmallFrameFailures = (key: string, failures: SmallFrameFailures): void =>
    writeItem(smallFrameFailuresKey(key), JSON.stringify(failures));

export const clearSmallFrameFailures = (key: string): void =>
    removeItem(smallFrameFailuresKey(key));

export const isSmallFrameAlignSwitchedOff = (): boolean =>
    readItem(SMALL_FRAME_ALIGN_SWITCH_KEY) === 'off';
