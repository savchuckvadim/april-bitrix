'use client';

import type { ReactNode } from 'react';
import { DealSaveFailureNotice } from '@/modules/features/deal-send';
import { FlowLayout } from '@/modules/processes/konstructor';
import { useSmallDisplay } from '../lib/hooks/use-small-display';

/**
 * Шаги сборки во фрейме Битрикса: во вкладке карточки CRM степпер компактный.
 * Над экранами документов стоит объявление «Сделка не сохранена», если
 * фоновое сохранение после «Далее: Документ» не удалось. Публичная версия
 * подключает FlowLayout сама — о встройке и сделке она не знает.
 */
export const FrameFlowLayout = ({ children }: { children: ReactNode }) => {
    const { isSmall } = useSmallDisplay();
    return (
        <FlowLayout compact={isSmall} notice={<DealSaveFailureNotice />}>
            {children}
        </FlowLayout>
    );
};
