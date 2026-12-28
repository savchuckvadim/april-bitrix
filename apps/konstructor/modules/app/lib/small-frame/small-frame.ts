import {
    createSmallFrameSession,
    isDetailTabPlacement,
    smallFrameCalibrationKey,
    type SmallFramePort,
} from '@workspace/bitrix';

/**
 * Вкладка карточки сама встаёт на весь экран: карточка Битрикса прокручивается
 * к шапке приложения, высота фрейма берётся по видимой области.
 * false возвращает прежнее поведение целиком: высота «окно минус запас», без
 * прокрутки карточки и без кнопки «Развернуть на весь экран» в шапке.
 */
const ALIGN_ENABLED = true;

/**
 * Полоска карточки над приложением, px: вплотную к верхнему краю шапка тёмной
 * темы сливалась с фоном Битрикса.
 */
const TOP_GAP_PX = 20;

/**
 * Сессия вкладки карточки, одна на страницу: наблюдатель высоты фрейма и
 * выравнивание карточки (как устроено — small-frame.util в @workspace/bitrix).
 */
export const smallFrameSession = createSmallFrameSession();

/**
 * Старт сессии, как только фрейм поднят и вид встройки известен: выравнивание
 * успевает пройти, пока виден экран загрузки. Не вкладка карточки — ничего не
 * происходит. Повторный вызов (кнопка ⟳) карточку не двигает.
 */
export const beginSmallFrame = (
    port: SmallFramePort,
    domain: string,
    placementCode: string,
): void => {
    if (!isDetailTabPlacement(placementCode)) return;
    smallFrameSession.begin(port, {
        storageKey: smallFrameCalibrationKey(domain, placementCode),
        align: ALIGN_ENABLED,
        topGap: TOP_GAP_PX,
    });
};
