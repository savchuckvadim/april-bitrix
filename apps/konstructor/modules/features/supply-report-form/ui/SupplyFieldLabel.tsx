'use client';

import type { ReactNode } from 'react';
import { MicroSpinner } from '@workspace/april-ui/feedback';
import { Label } from '@workspace/ui/components/label';

export interface SupplyFieldLabelProps {
    /** id поля, к которому относится подпись */
    htmlFor: string;
    required?: boolean;
    /** Значение сейчас записывается */
    saving?: boolean;
    children: ReactNode;
}

/** Подпись поля отчёта: звёздочка у обязательного, кружок, пока значение записывается. */
export const SupplyFieldLabel = ({ htmlFor, required, saving, children }: SupplyFieldLabelProps) => (
    <Label htmlFor={htmlFor} className="flex items-center gap-1">
        {children}
        {required ? <span className="text-destructive">*</span> : null}
        {saving ? <MicroSpinner size={12} /> : null}
    </Label>
);
