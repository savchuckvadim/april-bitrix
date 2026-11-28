'use client';

import { GlassDialog } from '@workspace/april-ui/surfaces';
import { DialogDescription, DialogHeader, DialogTitle } from '@workspace/ui/components/dialog';
import { ContactForm, type ContactFormProps } from './ContactForm';

export interface ContactFormDialogProps extends ContactFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
}

/**
 * Форма контакта в окне. Форма держит свой черновик и создаётся при открытии
 * окна заново, поэтому значения прошлого контакта в новое окно не попадают.
 */
export const ContactFormDialog = ({
    open,
    onOpenChange,
    title,
    description,
    ...form
}: ContactFormDialogProps) => (
    <GlassDialog
        open={open}
        onOpenChange={onOpenChange}
        size="md"
        intensity="soft"
        cardClassName="max-h-[90vh] gap-4 overflow-y-auto"
    >
        <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {open ? <ContactForm {...form} /> : null}
    </GlassDialog>
);
