'use client';

import type { ReactNode } from 'react';
import { DealSaveFailureNotice, useDealFlowSteps } from '@/modules/features/deal-send';
import { FlowLayout } from '@/modules/processes/konstructor';
import { useFullFlowEntry } from '../lib/hooks/use-full-flow-entry';
import { useShellChrome } from '../lib/hooks/use-shell-chrome';

/**
 * Шаги сборки во фрейме Битрикса: во вкладке карточки CRM степпер компактный.
 * Тонкий степпер во вкладке карточки, на экране выбора комплекта он скрыт
 * (решает resolveShellChrome). Над экранами документов стоит объявление «Сделка не сохранена», если
 * фоновое сохранение после «Далее: Документ» не удалось. Публичная версия
 * подключает FlowLayout сама — о встройке и сделке она не знает. Вход сюда
 * заканчивает экспресс-счёт.
 */
export const FrameFlowLayout = ({ children }: { children: ReactNode }) => {
    const chrome = useShellChrome();
    const dealSteps = useDealFlowSteps();
    useFullFlowEntry();
    return (
        <FlowLayout
            compact={chrome.stepper === 'slim'}
            showNav={chrome.stepper !== 'hidden'}
            notice={<DealSaveFailureNotice />}
            lockedSteps={dealSteps.lockedSteps}
            onStep={dealSteps.onStep}
        >
            {children}
        </FlowLayout>
    );
};
