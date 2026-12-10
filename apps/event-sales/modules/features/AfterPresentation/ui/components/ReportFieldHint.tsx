'use client';

import { FC, useState } from 'react';
import { CircleHelp } from 'lucide-react';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@workspace/ui/components/tooltip';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';

interface ReportFieldHintProps {
    /** О каком поле подсказка — для подписи кнопки. */
    label: string;
    /** Что хотят услышать в поле — построчно. */
    lines: readonly string[];
}

/**
 * Подсказка «?» у подписи пункта: полное описание того, что написать в
 * поле (вопросы пункта), — плейсхолдер поля при этом короткий.
 *
 * Открывается наведением и фокусом, а на таче — нажатием: обычная
 * подсказка Radix по нажатию закрывается, поэтому состояние своё и
 * нажатие переключает его (`preventDefault` гасит закрытие Radix).
 */
export const ReportFieldHint: FC<ReportFieldHintProps> = ({ label, lines }) => {
    const [open, setOpen] = useState(false);
    if (!lines.length) return null;

    return (
        <Tooltip open={open} onOpenChange={setOpen}>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    aria-label={`${PRESENTATION_REPORT_TEXT.questionsHint}: ${label}`}
                    className="inline-flex size-4 shrink-0 cursor-help items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                    onClick={event => {
                        event.preventDefault();
                        setOpen(value => !value);
                    }}
                >
                    <CircleHelp aria-hidden className="size-3.5" />
                </button>
            </TooltipTrigger>
            <TooltipContent side="top" align="start" className="max-w-80">
                <p className="font-medium">
                    {PRESENTATION_REPORT_TEXT.questionsHint}
                </p>
                {lines.map(line => (
                    <p key={line} className="text-primary-foreground/80">
                        {line}
                    </p>
                ))}
            </TooltipContent>
        </Tooltip>
    );
};
