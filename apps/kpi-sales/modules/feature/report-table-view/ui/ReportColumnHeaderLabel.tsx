'use client';

import { REPORT_COLUMN_ICON_CLASS } from '../consts/report-table-view.consts';
import type { ReportColumnHeaderContent } from '../lib/report-column-header.util';
import { REPORT_COLUMN_ICONS } from './report-column-icons';

/**
 * Содержимое шапки колонки в компактном виде: иконка (у бакетов звонков —
 * с коротким текстом) или короткое название. Экранный диктор читает полное
 * название колонки; на экране полное — в подсказке шапки таблицы.
 */
export const ReportColumnHeaderLabel = ({
    label,
    fullName,
    icon,
    withText,
}: ReportColumnHeaderContent) => {
    if (icon === null && label === fullName) return <>{label}</>;
    const Icon = icon === null ? null : REPORT_COLUMN_ICONS[icon];
    return (
        <>
            {Icon && <Icon className={REPORT_COLUMN_ICON_CLASS} aria-hidden />}
            {(!Icon || withText) && (
                <span aria-hidden className={Icon ? 'ml-0.5' : undefined}>
                    {label}
                </span>
            )}
            <span className="sr-only">{fullName}</span>
        </>
    );
};
