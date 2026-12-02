'use client';

import { FC } from 'react';
import { MicroSegmented } from '@workspace/april-ui';
import { Label } from '@workspace/ui/components/label';
import { Textarea } from '@workspace/ui/components/textarea';
import { cn } from '@workspace/ui/lib/utils';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';
import {
    DESIRE_OPTIONS,
    desireReasonLabel,
    type DesireDraft,
} from '../../lib/check-presentation.desire';
import type { CheckPresentationItem } from '../../type/check-presentation-type';

interface DesireFieldProps {
    item: CheckPresentationItem;
    draft: DesireDraft;
    isMissing: boolean;
    /** Значение переключателя «Хочу / Не хочу». */
    onChoice: (value: string) => void;
    onReason: (reason: string) => void;
}

/**
 * Пункт «Желание работать с Гарантом»: переключатель «Хочу / Не хочу» и
 * причина — «что понравилось» или «чего не хватило», по выбору.
 *
 * Пока выбор не сделан, ни один сегмент не подсвечен: пункт обязателен, и
 * выбор «по умолчанию» выглядел бы ответом, которого менеджер не давал.
 * Старый текст без выбора стоит в поле причины как есть.
 */
export const DesireField: FC<DesireFieldProps> = ({
    item,
    draft,
    isMissing,
    onChoice,
    onReason,
}) => (
    <div className="space-y-1.5">
        <Label className={cn(isMissing && 'text-destructive')}>
            {item.title}
            {item.required && ' *'}
        </Label>
        <div className="flex flex-wrap items-center gap-2">
            <MicroSegmented
                ariaLabel={item.title}
                value={draft.choice ?? undefined}
                options={DESIRE_OPTIONS}
                onChange={onChoice}
            />
            {!draft.choice && (
                <span
                    className={cn(
                        'text-xs',
                        isMissing
                            ? 'font-medium text-destructive'
                            : 'text-muted-foreground',
                    )}
                >
                    {PRESENTATION_REPORT_TEXT.desireChoiceHint}
                </span>
            )}
        </div>
        <Label className="text-xs text-muted-foreground">
            {desireReasonLabel(draft.choice)}
        </Label>
        <Textarea
            rows={2}
            value={draft.reason}
            aria-label={desireReasonLabel(draft.choice)}
            aria-invalid={isMissing}
            onChange={e => onReason(e.target.value)}
        />
    </div>
);
