'use client';

import { useEffect } from 'react';
import { Bitrix, watchSmallFrameHeight } from '@workspace/bitrix';
import { useAppSelector } from './redux';

/**
 * Вкладка карточки CRM («маленький экран»): фрейм на всю ширину блока и
 * высотой с окно браузера, скролл внутри приложения, скруглённая рамка —
 * как в конструкторе и event-sales. Возвращает, включён ли этот режим.
 */
export const useSmallFrame = (): boolean => {
    const isSmall = useAppSelector(state => state.app.display.isDetailTab);
    const initialized = useAppSelector(state => state.app.initialized);

    useEffect(() => {
        if (!initialized || !isSmall) return;
        return watchSmallFrameHeight(Bitrix.getService().api);
    }, [initialized, isSmall]);

    return isSmall;
};
