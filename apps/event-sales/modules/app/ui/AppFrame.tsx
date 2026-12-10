'use client';

import type { ReactNode } from 'react';
import { HostFrame } from '@workspace/april-ui/surfaces';

export interface AppFrameProps {
    /** Вкладка задачи: экран течёт по контенту, фрейм подгоняется под него. */
    selfSized: boolean;
    /** Вкладка карточки CRM: скруглённая рамка на фоне карточки Битрикса. */
    framed: boolean;
    children: ReactNode;
}

/**
 * Каркас приложения: в самоподгоняемой встройке — просто поток контента, в
 * остальных — на всю высоту фрейма, шапка над внутренним скроллом.
 *
 * `isolate` (isolation: isolate) — свой контекст наложения: фон-призрак схемы
 * (ThemeBackdrop, z-index: -1) рисуется над фоном каркаса, но под контентом.
 * Содержащим блоком для fixed изоляция НЕ делает — фон остаётся по окну.
 * Ни transform, ни filter, ни backdrop-filter на каркасе быть не должно.
 */
export const AppFrame = ({ selfSized, framed, children }: AppFrameProps) =>
    selfSized ? (
        <div className="isolate">{children}</div>
    ) : (
        <HostFrame framed={framed} className="isolate flex flex-col">
            {children}
        </HostFrame>
    );
