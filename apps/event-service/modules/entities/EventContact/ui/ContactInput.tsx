import { ComponentProps, FC } from 'react';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';

interface ContactInputProps
    extends Pick<
        ComponentProps<'input'>,
        'type' | 'placeholder' | 'readOnly' | 'onFocus'
    > {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    /** Пометка у подписи; не указано — без пометки. */
    isRequired?: boolean;
}

/** Строка окна контакта: подпись, поле и ошибка под ним. */
export const ContactInput: FC<ContactInputProps> = ({
    id,
    label,
    error,
    isRequired,
    onChange,
    ...input
}) => (
    <div className="space-y-1.5">
        <Label htmlFor={id} className="gap-1">
            {label}
            {isRequired && (
                <span aria-hidden className="text-destructive">
                    •
                </span>
            )}
            {isRequired === false && (
                <span className="text-xs font-normal text-muted-foreground">
                    необязательно
                </span>
            )}
        </Label>
        <Input
            {...input}
            id={id}
            autoComplete="off"
            aria-required={isRequired}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={event => onChange(event.target.value)}
        />
        {error && (
            <p
                id={`${id}-error`}
                role="alert"
                className="text-sm text-destructive"
            >
                {error}
            </p>
        )}
    </div>
);
