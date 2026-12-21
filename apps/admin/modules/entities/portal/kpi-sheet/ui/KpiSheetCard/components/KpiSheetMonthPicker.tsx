'use client';

import { useState } from 'react';
import {
    KPI_SHEET_MIN_MONTH,
    KPI_SHEET_TEXT,
} from '../../../consts/kpi-sheet.const';
import { acceptKpiSheetMonth } from '../../../lib/kpi-sheet-period';

interface KpiSheetMonthPickerProps {
    /** Выбранный месяц (yyyy-MM). */
    month: string;
    /** Последний месяц, который можно выбрать (текущий). */
    maxMonth: string;
    onChange: (month: string) => void;
}

/**
 * Месяц дней карточки — всегда на экране, даже если запрос месяца упал.
 * Набираемое значение живёт в поле, а наверх уходит только месяц с
 * 2020-01 по текущий: недонабранный год («0020-12») и будущий месяц
 * сервер отклонил бы.
 */
export const KpiSheetMonthPicker = ({
    month,
    maxMonth,
    onChange,
}: KpiSheetMonthPickerProps) => {
    const [draft, setDraft] = useState(month);
    return (
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
            {KPI_SHEET_TEXT.monthLabel}
            <input
                type="month"
                value={draft}
                min={KPI_SHEET_MIN_MONTH}
                max={maxMonth}
                onChange={event => {
                    setDraft(event.target.value);
                    const next = acceptKpiSheetMonth(
                        event.target.value,
                        new Date(),
                    );
                    if (next) onChange(next);
                }}
                onBlur={() => setDraft(month)}
                className="h-7 rounded-md border bg-background px-2 text-sm text-foreground"
            />
        </label>
    );
};
