'use client';

import type { ReactNode } from 'react';
import { FlowLayout } from '@/modules/processes/konstructor';
import { EXPRESS_INVOICE_SURFACE, FlowSurfaceProvider } from '@/modules/shared/lib/routing';
import { useExpressFlow } from '../lib/hooks/use-express-flow';
import { useShellChrome } from '../lib/hooks/use-shell-chrome';
import { ExpressFlowSkeleton } from './ExpressFlowSkeleton';

/**
 * Экспресс-счёт новой сделки: свой степпер «Параметры → Счёт» над экранами
 * /express/*. Поверхность меняет только шаги: «Далее» с параметров ведёт на
 * счёт, «Назад» с них — на старт. Во вкладке карточки степпер тонкий. Пока
 * вход не решён (или ведёт прочь) — каркас шага.
 */
export const ExpressFlowLayout = ({ children }: { children: ReactNode }) => {
    const chrome = useShellChrome();
    const express = useExpressFlow();
    if (!express.isAllowed) return <ExpressFlowSkeleton kind={express.skeleton} />;

    return (
        <FlowSurfaceProvider surface={EXPRESS_INVOICE_SURFACE}>
            <FlowLayout
                compact={chrome.stepper === 'slim'}
                showNav={chrome.stepper !== 'hidden'}
                lockedSteps={express.lockedSteps}
                nextLockedSteps={express.lockedSteps}
                onStep={express.onStep}
            >
                {children}
            </FlowLayout>
        </FlowSurfaceProvider>
    );
};
