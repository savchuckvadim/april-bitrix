'use client';

import { FC } from 'react';
import { MicroField, MicroSegmented } from '@workspace/april-ui';
import { Label } from '@workspace/ui/components/label';
import { Textarea } from '@workspace/ui/components/textarea';
import { cn } from '@workspace/ui/lib/utils';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';
import { REPORT_FIELD_ROWS } from '../../data/presentation-report.layout';
import {
    DESIRE_OPTIONS,
    desireReasonLabel,
    type DesireDraft,
} from '../../lib/check-presentation.desire';
import { reportFieldHeightStyle } from '../../lib/check-presentation.field-size';
import { itemLabel } from '../../lib/check-presentation.format';
import type { CheckPresentationItem } from '../../type/check-presentation-type';

interface DesireFieldProps {
    item: CheckPresentationItem;
    /** id поля причины — уникальный для экземпляра формы. */
    fieldId: string;
    draft: DesireDraft;
    isMissing: boolean;
    /** Значение переключателя «Хочу / Не хочу / Не выяснил». */
    onChoice: (value: string) => void;
    onReason: (reason: string) => void;
}

/**
 * Пункт «Желание работать с Гарантом»: переключатель «Хочу / Не хочу /
 * Не выяснил» и причина — «что понравилось», «чего не хватило» или «почему
 * не выяснили», по выбору. «Не выяснил» — ответ: пункт им заполнен.
 *
 * Подпись у каждого поля одна: заголовок пункта — подпись группы (не
 * `<label>`), у переключателя — своя aria-подпись, у поля причины — своя
 * подпись по выбору.
 *
 * Пока выбор не сделан, ни один сегмент не подсвечен: пункт обязателен, и
 * выбор «по умолчанию» выглядел бы ответом, которого менеджер не давал.
 * Старый текст без выбора стоит в поле причины как есть.
 */
export const DesireField: FC<DesireFieldProps> = ({
    item,
    fieldId,
    draft,
    isMissing,
    onChoice,
    onReason,
}) => (
    <div role="group" aria-label={item.title} className="space-y-1.5">
        <p
            className={cn(
                'text-sm font-medium',
                isMissing ? 'text-destructive' : 'text-foreground',
            )}
        >
            {itemLabel(item)}
        </p>
        <MicroField
            label={
                draft.choice ? undefined : PRESENTATION_REPORT_TEXT.desireChoiceHint
            }
            required
            invalid={isMissing}
        >
            <MicroSegmented
                ariaLabel={item.title}
                value={draft.choice ?? undefined}
                options={DESIRE_OPTIONS}
                onChange={onChoice}
            />
        </MicroField>
        <div>
            <Label
                htmlFor={fieldId}
                className="mb-1 block text-sm font-medium text-foreground"
            >
                {desireReasonLabel(draft.choice)}
            </Label>
            {/* Высота — как у остальных полей отчёта: стартует низким и
                растёт по мере ввода (REPORT_FIELD_ROWS). */}
            <Textarea
                id={fieldId}
                rows={REPORT_FIELD_ROWS.min}
                style={reportFieldHeightStyle(REPORT_FIELD_ROWS.min)}
                className="resize-y"
                value={draft.reason}
                onChange={e => onReason(e.target.value)}
            />
        </div>
    </div>
);
