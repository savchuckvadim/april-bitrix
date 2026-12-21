interface KpiSheetDateInputProps {
    label: string;
    /** День yyyy-MM-dd. */
    value: string;
    /** Последний день, который можно выбрать. */
    max: string;
    onChange: (value: string) => void;
}

/** Поле дня с подписью — края периода «Записать сейчас». */
export const KpiSheetDateInput = ({
    label,
    value,
    max,
    onChange,
}: KpiSheetDateInputProps) => (
    <label className="flex items-center gap-1 text-xs text-muted-foreground">
        {label}
        <input
            type="date"
            value={value}
            max={max}
            onChange={event => onChange(event.target.value)}
            className="h-7 rounded-md border bg-background px-2 text-sm text-foreground"
        />
    </label>
);
