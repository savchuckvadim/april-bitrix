import { Bitrix, isDetailTabPlacement } from '@workspace/bitrix';

/**
 * Подогнать фрейм под содержимое. Во вкладке карточки высоту держит
 * useSmallFrame (с окно браузера) — там под содержимое не тянем.
 */
export const fitFrame = async (): Promise<void> => {
    try {
        const api = Bitrix.getService()?.api;
        if (!api || isDetailTabPlacement(api.getPlacement()?.placement)) return;
        await api.getFit();
    } catch {
        // Фрейм скрыли или его нет — подгонять нечего.
    }
};
