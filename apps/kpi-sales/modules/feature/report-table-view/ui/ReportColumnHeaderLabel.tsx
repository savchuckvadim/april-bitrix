'use client';

import {
    REPORT_COLUMN_ICON_CLASS,
    type ReportColumnIconCode,
} from '../consts/report-table-view.consts';
import { REPORT_COLUMN_ICONS } from './report-column-icons';

interface ReportColumnHeaderLabelProps {
    /** Короткое название колонки: текст шапки или имя иконки для экранного диктора. */
    label: string;
    /** Иконка вместо текста; нет — текст. */
    icon: ReportColumnIconCode | null;
}

/**
 * Содержимое шапки колонки в компактном виде: иконка (с коротким названием
 * для диктора) или короткое название. Полное название — в подсказке шапки
 * таблицы.
 */
export const ReportColumnHeaderLabel = ({
    label,
    icon,
}: ReportColumnHeaderLabelProps) => {
    if (icon === null) return <>{label}</>;
    const Icon = REPORT_COLUMN_ICONS[icon];
    return (
        <Icon
            className={REPORT_COLUMN_ICON_CLASS}
            role="img"
            aria-label={label}
        />
    );
};
