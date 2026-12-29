'use client';

import type { ReactNode } from 'react';
import { HostFrame } from '@workspace/april-ui/surfaces';

export interface AppFrameProps {
    /** Вкладка задачи: содержимое течёт, фрейм подгоняется под него. */
    selfSized: boolean;
    /** Вкладка карточки CRM: рамка на фоне карточки Битрикса. */
    framed: boolean;
    header: ReactNode;
    children: ReactNode;
}

/**
 * Каркас: в самоподгоняемой вкладке — просто поток содержимого, в остальных
 * местах — на высоту фрейма, шапка над внутренней прокруткой.
 */
export const AppFrame = ({
    selfSized,
    framed,
    header,
    children,
}: AppFrameProps) =>
    selfSized ? (
        <div>
            {header}
            {children}
        </div>
    ) : (
        <HostFrame framed={framed} className="flex flex-col">
            {header}
            <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
                {children}
            </div>
        </HostFrame>
    );
