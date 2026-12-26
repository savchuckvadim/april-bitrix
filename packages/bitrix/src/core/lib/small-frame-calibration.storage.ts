/**
 * Калибровка вкладки карточки и счётчик сбоев выравнивания в localStorage.
 * Хранилище во фрейме бывает закрыто (инкогнито, запрет сторонних данных в
 * браузере). Без него калибровку негде хранить, и каждый вход шёл бы с
 * пробой и прыжком карточки, поэтому сессия сначала проверяет хранилище
 * (`isSmallFrameStorageWorking`) и без него карточку при входе не двигает.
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

const STORAGE_CHECK_KEY = 'april:small-frame:check';

/**
 * Хранилище работает: пробная запись читается обратно. Одного наличия
 * `localStorage` мало: в закрытом хранилище объект есть, но запись бросает
 * ошибку или молча теряется.
 */
export const isSmallFrameStorageWorking = (): boolean => {
    try {
        const store = storage();
        if (!store) return false;
        store.setItem(STORAGE_CHECK_KEY, '1');
        const isKept = store.getItem(STORAGE_CHECK_KEY) === '1';
        store.removeItem(STORAGE_CHECK_KEY);
        return isKept;
    } catch {
        return false;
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
