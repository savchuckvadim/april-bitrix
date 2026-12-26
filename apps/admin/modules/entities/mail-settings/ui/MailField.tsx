import type { ComponentProps } from 'react';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';

interface MailFieldProps extends Omit<ComponentProps<typeof Input>, 'onChange' | 'id'> {
    id: string;
    label: string;
    hint?: string;
    error?: string;
    onChange: (value: string) => void;
}

/** Поле формы почты: подпись, ввод, подсказка и ошибка. */
export const MailField = ({ id, label, hint, error, onChange, ...input }: MailFieldProps) => (
    <div className="space-y-1">
        <Label htmlFor={id}>{label}</Label>
        <Input
            {...input}
            id={id}
            aria-invalid={error ? true : undefined}
            onChange={(event) => onChange(event.target.value)}
        />
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
);
