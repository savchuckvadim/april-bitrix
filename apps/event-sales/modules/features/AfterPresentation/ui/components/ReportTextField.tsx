'use client';

import { FC, ReactNode } from 'react';
import { HintTooltip } from '@workspace/april-ui';
import { Label } from '@workspace/ui/components/label';
import { Textarea } from '@workspace/ui/components/textarea';
import { cn } from '@workspace/ui/lib/utils';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';
import {
    reportFieldHeightStyle,
    reportFieldStartRows,
} from '../../lib/check-presentation.field-size';
import { itemLabel } from '../../lib/check-presentation.format';
import type { CheckPresentationItem } from '../../type/check-presentation-type';

interface ReportTextFieldProps {
    item: CheckPresentationItem;
    /** id поля — уникальный для экземпляра формы. */
    fieldId: string;
    value: string;
    isMissing: boolean;
    onChange: (text: string) => void;
    /** Необязательное дополнение под полем (конкуренты у «С какой системой»). */
    children?: ReactNode;
}

/**
 * Текстовый пункт отчёта — ОДНО поле (03.12.2026, решение владельца: «в
 * принципе все эти вопросы можно сказать единичные»).
 *
 * Вопросы пункта — плейсхолдером поля и подсказкой на подписи (видна и
 * посреди набора, когда плейсхолдер уже скрыт). Отдельных полей на вопрос,
 * «общего ответа» и кнопки разбивки нет.
 *
 * В поле — значение ответа как есть: и набранное сейчас, и сохранённое
 * прежней формой в любом виде (общий ответ, строки «N. вопрос — ответ») —
 * при повторном открытии оно не теряется.
 *
 * Поле стартует низким и растёт по мере ввода (`REPORT_FIELD_ROWS`).
 */
export const ReportTextField: FC<ReportTextFieldProps> = ({
    item,
    fieldId,
    value,
    isMissing,
    onChange,
    children,
}) => {
    const questions = item.questions ?? [];
    const rows = reportFieldStartRows(questions);

    return (
        <div className="space-y-1.5">
            <HintTooltip
                title={PRESENTATION_REPORT_TEXT.questionsHint}
                lines={questions}
                side="right"
            >
                <Label
                    htmlFor={fieldId}
                    className={cn(
                        'cursor-help',
                        isMissing && 'text-destructive',
                    )}
                >
                    {itemLabel(item)}
                </Label>
            </HintTooltip>
            <Textarea
                id={fieldId}
                rows={rows}
                style={reportFieldHeightStyle(rows)}
                className="resize-y"
                value={value}
                placeholder={item.placeholder}
                aria-invalid={isMissing}
                onChange={e => onChange(e.target.value)}
            />
            {children}
        </div>
    );
};
