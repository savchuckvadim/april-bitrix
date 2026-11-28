'use client';

import { X } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';

export interface ContactsNoticeProps {
    text: string;
    onDismiss: () => void;
}

/** Сообщение над списком: отказ при правке в таблице, контакт создан не до конца. */
export const ContactsNotice = ({ text, onDismiss }: ContactsNoticeProps) => (
    <div
        role="alert"
        className="flex items-start justify-between gap-3 rounded-lg border border-warning bg-warning/10 px-4 py-3 text-sm"
    >
        <p>{text}</p>
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-my-1.5 -mr-2 size-7 shrink-0"
            aria-label="Закрыть сообщение"
            onClick={onDismiss}
        >
            <X aria-hidden />
        </Button>
    </div>
);
