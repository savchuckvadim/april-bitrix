'use client';

import { FC } from 'react';
import { MicroSegmented } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import {
    DESIRE_OPTIONS,
    desireReasonLabel,
    type DesireDraft,
} from '../../lib/check-presentation.desire';
import { itemHintLines, itemLabel } from '../../lib/check-presentation.format';
import type { CheckPresentationItem } from '../../type/check-presentation-type';
import { ReportFieldRow } from './ReportFieldRow';
import { ReportTextArea } from './ReportTextArea';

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
 * Не выяснил» и причина — однострочным полем в той же строке («что
 * понравилось», «чего не хватило» или «почему не выяснили» — плейсхолдером
 * и подписью поля). «Не выяснил» — ответ: пункт им заполнен.
 *
 * Пока выбор не сделан, ни один сегмент не подсвечен: пункт обязателен, и
 * выбор «по умолчанию» выглядел бы ответом, которого менеджер не давал.
 * Незаполненный пункт подсвечен красной подписью и рамкой переключателя —
 * отдельной строки-подсказки «Выберите…» нет (10.12.2026).
 * Старый текст без выбора стоит в поле причины как есть.
 */
export const DesireField: FC<DesireFieldProps> = ({
    item,
    fieldId,
    draft,
    isMissing,
    onChoice,
    onReason,
}) => {
    const reasonLabel = desireReasonLabel(draft.choice);
    return (
        <ReportFieldRow
            label={itemLabel(item)}
            hint={itemHintLines(item)}
            isMissing={isMissing}
        >
            <div
                role="group"
                aria-label={item.title}
                className="flex flex-wrap items-center gap-2"
            >
                <MicroSegmented
                    ariaLabel={item.title}
                    size="sm"
                    value={draft.choice ?? undefined}
                    options={DESIRE_OPTIONS}
                    onChange={onChoice}
                    className={cn(
                        'shrink-0',
                        isMissing && 'ring-1 ring-destructive',
                    )}
                />
                <ReportTextArea
                    id={fieldId}
                    aria-label={reasonLabel}
                    placeholder={reasonLabel}
                    className="min-w-40 flex-1"
                    value={draft.reason}
                    onChange={e => onReason(e.target.value)}
                />
            </div>
        </ReportFieldRow>
    );
};
