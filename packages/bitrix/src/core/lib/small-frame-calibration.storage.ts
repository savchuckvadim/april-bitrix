/**
 * Калибровка вкладки карточки в localStorage. Хранилище во фрейме бывает
 * закрыто (запрет сторонних данных в браузере): тогда калибровка живёт до
 * перезагрузки страницы, а каждое новое открытие начинается с пробы.
 */
import {
    parseSmallFrameCalibration,
    type SmallFrameCalibration,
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

export const readSmallFrameCalibration = (key: string): SmallFrameCalibration | null => {
    try {
        return parseSmallFrameCalibration(storage()?.getItem(key));
    } catch {
        return null;
    }
};

export const writeSmallFrameCalibration = (
    key: string,
    calibration: SmallFrameCalibration,
): void => {
    try {
        storage()?.setItem(key, JSON.stringify(calibration));
    } catch {
        // хранилище закрыто или переполнено: калибровка остаётся в памяти страницы
    }
};

export const removeSmallFrameCalibration = (key: string): void => {
    try {
        storage()?.removeItem(key);
    } catch {
        // хранилище закрыто: удалять нечего
    }
};

export const isSmallFrameAlignSwitchedOff = (): boolean => {
    try {
        return storage()?.getItem(SMALL_FRAME_ALIGN_SWITCH_KEY) === 'off';
    } catch {
        return false;
    }
};
