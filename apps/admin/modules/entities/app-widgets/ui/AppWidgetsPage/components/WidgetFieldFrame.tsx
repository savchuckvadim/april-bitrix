import type { ReactNode } from 'react';
import { Label } from '@workspace/ui/components/label';
import {
    WIDGET_FIELD_LABEL,
    WIDGET_SOURCE_LABEL,
} from '../../../consts/app-widgets.const';
import type { WidgetField, WidgetValueSource } from '../../../model';

interface WidgetFieldFrameProps {
    /** id поля ввода: с ним связаны подпись и текст ошибки. */
    id: string;
    /** id текста ошибки — для `aria-describedby` поля. */
    errorId: string;
    field: WidgetField;
    source: WidgetValueSource;
    error: string | undefined;
    children: ReactNode;
}

/** Подпись поля, откуда взято действующее значение, само поле и ошибка. */
export const WidgetFieldFrame = ({
    id,
    errorId,
    field,
    source,
    error,
    children,
}: WidgetFieldFrameProps) => (
    <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor={id}>{WIDGET_FIELD_LABEL[field]}</Label>
            <span className="text-xs text-muted-foreground">
                {WIDGET_SOURCE_LABEL[source]}
            </span>
        </div>
        {children}
        {error && (
            <p id={errorId} className="text-xs text-destructive">
                {error}
            </p>
        )}
    </div>
);
