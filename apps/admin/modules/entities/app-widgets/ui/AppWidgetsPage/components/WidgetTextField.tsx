'use client';

import { Input } from '@workspace/ui/components/input';
import type {
    AppWidgetCode,
    WidgetField,
    WidgetValueSource,
} from '../../../model';
import { WidgetFieldFrame } from './WidgetFieldFrame';

interface WidgetTextFieldProps {
    widgetCode: AppWidgetCode;
    field: Exclude<WidgetField, 'places'>;
    source: WidgetValueSource;
    value: string;
    error: string | undefined;
    disabled: boolean;
    onChange: (value: string) => void;
}

/** Текстовое поле виджета: название или адрес. */
export const WidgetTextField = ({
    widgetCode,
    field,
    source,
    value,
    error,
    disabled,
    onChange,
}: WidgetTextFieldProps) => {
    const id = `app-widget-${widgetCode}-${field}`;
    const errorId = `${id}-error`;

    return (
        <WidgetFieldFrame
            id={id}
            errorId={errorId}
            field={field}
            source={source}
            error={error}
        >
            <Input
                id={id}
                value={value}
                disabled={disabled}
                autoComplete="off"
                spellCheck={false}
                inputMode={field === 'frontUrl' ? 'url' : undefined}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onChange={event => onChange(event.target.value)}
            />
        </WidgetFieldFrame>
    );
};
