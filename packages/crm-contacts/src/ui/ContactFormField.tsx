'use client';

import type { ReactNode } from 'react';
import { Label } from '@workspace/ui/components/label';

export interface ContactFormFieldProps {
    id: string;
    label: string;
    /** Текст ошибки под полем. */
    error?: string | null;
    children: ReactNode;
}

/** Подпись, поле и текст ошибки под ним. */
export const ContactFormField = ({ id, label, error, children }: ContactFormFieldProps) => (
    <div className="flex flex-col gap-1.5">
        <Label htmlFor={id}>{label}</Label>
        {children}
        {error ? (
            <p role="alert" className="text-xs text-destructive">
                {error}
            </p>
        ) : null}
    </div>
);
