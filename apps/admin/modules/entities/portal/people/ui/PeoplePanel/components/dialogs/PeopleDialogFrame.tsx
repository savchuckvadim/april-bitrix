'use client';

import type { ReactNode } from 'react';
import { GlassDialog, type GlassDialogSize } from '@workspace/april-ui/surfaces';
import {
    DialogDescription,
    DialogTitle,
} from '@workspace/ui/components/dialog';

interface PeopleDialogFrameProps {
    title: string;
    description?: string;
    size?: GlassDialogSize;
    /** Идёт запрос — окно не закрывается, иначе пропадёт его итог. */
    isBusy?: boolean;
    onClose: () => void;
    /** Кнопки внизу. */
    footer: ReactNode;
    children: ReactNode;
}

/** Окно экрана «Сотрудники»: заголовок, прокручиваемое тело, кнопки. */
export const PeopleDialogFrame = ({
    title,
    description,
    size = 'sm',
    isBusy = false,
    onClose,
    footer,
    children,
}: PeopleDialogFrameProps) => (
    <GlassDialog
        open
        onOpenChange={open => {
            if (!open && !isBusy) onClose();
        }}
        size={size}
        intensity="soft"
        cardClassName="max-h-[85vh] gap-4"
    >
        <div className="flex flex-col gap-1 pr-6">
            <DialogTitle className="text-base font-semibold">
                {title}
            </DialogTitle>
            {description && (
                <DialogDescription>{description}</DialogDescription>
            )}
        </div>
        <div className="-mx-1 flex min-h-0 flex-col gap-4 overflow-y-auto px-1 py-0.5">
            {children}
        </div>
        <div className="flex flex-wrap justify-end gap-2">{footer}</div>
    </GlassDialog>
);
