'use client';

import { TriangleAlert } from 'lucide-react';
import { RequisitesLink } from '../RequisitesLink/RequisitesLink';

export interface BlockerNoteProps {
    /** Почему кнопка неактивна; null — ничего не рисуется. */
    reason: string | null;
    /** Причина снимается в реквизитах: рядом ссылка туда. */
    needsRequisites?: boolean;
}

/**
 * Причина неактивной кнопки под ней: плашка с иконкой, чтобы её было видно
 * сразу, без вглядывания в мелкую серую строку.
 */
export const BlockerNote = ({ reason, needsRequisites = false }: BlockerNoteProps) =>
    reason ? (
        <div role="status" className="flex items-start gap-2 rounded-md bg-warning/10 px-3 py-2 text-xs text-warning">
            <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
            <div className="flex flex-col gap-1">
                <span>{reason}</span>
                {needsRequisites ? <RequisitesLink /> : null}
            </div>
        </div>
    ) : null;
