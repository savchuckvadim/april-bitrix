'use client';

import type { ReactNode } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';

export interface PlainDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    /** Кнопки внизу окна */
    footer: ReactNode;
    children: ReactNode;
}

/**
 * Обычное окно для ежедневных вопросов: плотный фон, без стекла и размытия.
 * Галочки и поля на нём читаются в любой теме.
 */
export const PlainDialog = ({ open, onOpenChange, title, description, footer, children }: PlainDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card text-card-foreground sm:max-w-md">
            <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                {description ? <DialogDescription>{description}</DialogDescription> : null}
            </DialogHeader>
            {children}
            <DialogFooter>{footer}</DialogFooter>
        </DialogContent>
    </Dialog>
);
