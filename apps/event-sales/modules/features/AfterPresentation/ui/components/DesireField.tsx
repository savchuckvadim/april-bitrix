'use client';

import { FC } from 'react';
import { ALabel, AText, MicroField, MicroSegmented } from '@workspace/april-ui';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';
import {
    DESIRE_OPTIONS,
    desireReasonLabel,
    type DesireDraft,
} from '../../lib/check-presentation.desire';
import { itemLabel } from '../../lib/check-presentation.format';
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
        <ALabel
            htmlId={`input-${item.id}`}
            label={itemLabel(item)}
            errorMessage={isMissing ? itemLabel(item) : null}
        />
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
        <AText
            label={desireReasonLabel(draft.choice)}
            height={2}
            nameForHandler={item.id}
            current={draft.reason}
            handleChange={onReason}
            handleBlur={() => undefined}
        />
    </div>
);
