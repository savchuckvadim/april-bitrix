'use client';

import { FC } from 'react';
import { reportFieldStartRows } from '../../lib/check-presentation.field-size';
import {
    itemHintLines,
    itemLabel,
    itemPlaceholder,
} from '../../lib/check-presentation.format';
import type { CheckPresentationItem } from '../../type/check-presentation-type';
import { ReportFieldRow } from './ReportFieldRow';
import { ReportTextArea } from './ReportTextArea';

interface ReportTextFieldProps {
    item: CheckPresentationItem;
    /** id поля — уникальный для экземпляра формы. */
    fieldId: string;
    value: string;
    isMissing: boolean;
    onChange: (text: string) => void;
}

/**
 * Текстовый пункт отчёта — ОДНО поле (03.12.2026), с 10.12.2026 в одну
 * строку с подписью слева: короткая подпись, короткий плейсхолдер, вопросы
 * пункта — подсказкой «?».
 *
 * В поле — значение ответа как есть: и набранное сейчас, и сохранённое
 * прежней формой в любом виде — при повторном открытии оно не теряется.
 */
export const ReportTextField: FC<ReportTextFieldProps> = ({
    item,
    fieldId,
    value,
    isMissing,
    onChange,
}) => (
    <ReportFieldRow
        label={itemLabel(item)}
        htmlFor={fieldId}
        hint={itemHintLines(item)}
        isMissing={isMissing}
    >
        <ReportTextArea
            id={fieldId}
            startRows={reportFieldStartRows(item.code)}
            value={value}
            placeholder={itemPlaceholder(item)}
            aria-invalid={isMissing}
            onChange={e => onChange(e.target.value)}
        />
    </ReportFieldRow>
);
