'use client';

import { MicroSpinner } from '@workspace/april-ui/feedback';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';

export interface ContractConfirmFieldProps {
    id: string;
    label: string;
    type: 'date' | 'number';
    value: string;
    saving?: boolean;
    hint?: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
}

/** Поле окна подтверждения: подпись, ввод, индикатор записи в Bitrix и подсказка. */
export const ContractConfirmField = ({
    id,
    label,
    type,
    value,
    saving,
    hint,
    onChange,
    onBlur,
}: ContractConfirmFieldProps) => (
    <div className="flex flex-col gap-1">
        <Label htmlFor={id} className="flex items-center gap-1">
            {label}
            {saving ? <MicroSpinner size={12} /> : null}
        </Label>
        <Input
            id={id}
            type={type}
            min={type === 'number' ? 1 : undefined}
            inputMode={type === 'number' ? 'numeric' : undefined}
            value={value}
            onChange={event => onChange(event.target.value)}
            onBlur={onBlur}
        />
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
);
