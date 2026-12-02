'use client';

import { MicroSegmented } from '@workspace/april-ui/fields';
import type { CallViewChoiceOption } from '../lib/report-settings-call-view';

interface ReportSettingsCallViewChoiceProps {
    label: string;
    /** Одна строка: что изменится для сотрудника. */
    hint: string;
    /** Дополнительная пометка под подсказкой (у выбранного варианта). */
    note?: string;
    options: CallViewChoiceOption[];
    value: string;
    onChange: (value: string) => void;
}

/** Выбор одного варианта вида разбора: подпись, варианты рядом, подсказка. */
export const ReportSettingsCallViewChoice = ({
    label,
    hint,
    note,
    options,
    value,
    onChange,
}: ReportSettingsCallViewChoiceProps) => (
    <div className="space-y-1.5 rounded-md border border-border/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium">{label}</span>
            <MicroSegmented ariaLabel={label} options={options} value={value} onChange={onChange} />
        </div>
        <p className="text-xs text-muted-foreground">{hint}</p>
        {note && <p className="text-xs text-warning">{note}</p>}
    </div>
);
