'use client';

import { Label } from '@workspace/ui/components/label';
import { RadioGroup, RadioGroupItem } from '@workspace/ui/components/radio-group';
import { cn } from '@workspace/ui/lib/utils';
import type { RqFromInnTypeItem } from '../lib/rq-from-inn-view.util';

export interface RqFromInnTypeChoiceProps {
    types: readonly RqFromInnTypeItem[];
    /** Выбранный код; не выбран — пустая строка. */
    value: string;
    /** Почему часть типов недоступна. */
    hint: string | null;
    disabled: boolean;
    onChange: (code: string) => void;
}

/** Тип клиента: те же пункты, что у чипа в шапке; не подходящие к ИНН недоступны. */
export const RqFromInnTypeChoice = ({ types, value, hint, disabled, onChange }: RqFromInnTypeChoiceProps) => (
    <div className="space-y-2">
        <Label id="rq-from-inn-type-label">Тип клиента</Label>
        <RadioGroup
            aria-labelledby="rq-from-inn-type-label"
            value={value}
            disabled={disabled}
            onValueChange={onChange}
            className="grid-cols-2 gap-2"
        >
            {types.map(type => (
                <label
                    key={type.code}
                    className={cn('flex items-center gap-2 text-sm', type.disabled && 'text-muted-foreground')}
                >
                    <RadioGroupItem value={type.code} disabled={type.disabled} />
                    {type.label}
                </label>
            ))}
        </RadioGroup>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
);
