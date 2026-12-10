'use client';

import { ComponentProps, FC } from 'react';
import { Textarea } from '@workspace/ui/components/textarea';
import { cn } from '@workspace/ui/lib/utils';
import { REPORT_FIELD_ROWS } from '../../data/presentation-report.layout';
import { reportFieldHeightStyle } from '../../lib/check-presentation.field-size';

interface ReportTextAreaProps
    extends Omit<ComponentProps<typeof Textarea>, 'rows' | 'style'> {
    /** Стартовая высота в строках (по умолчанию — одна). */
    startRows?: number;
}

/**
 * Поле ввода отчёта: начинается с одной строки (или `startRows`) и растёт
 * по содержимому до потолка `REPORT_FIELD_ROWS.max`; тянуть мышью нельзя —
 * высота всегда по тексту.
 */
export const ReportTextArea: FC<ReportTextAreaProps> = ({
    startRows = REPORT_FIELD_ROWS.min,
    className,
    ...props
}) => (
    <Textarea
        rows={startRows}
        style={reportFieldHeightStyle(startRows)}
        className={cn('resize-none', className)}
        {...props}
    />
);
