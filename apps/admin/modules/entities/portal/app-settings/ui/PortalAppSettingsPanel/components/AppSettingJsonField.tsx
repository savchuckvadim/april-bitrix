'use client';

import { Button } from '@workspace/ui/components/button';
import { Textarea } from '@workspace/ui/components/textarea';
import { APP_SETTINGS_TEXT } from '../../../consts/app-settings.const';
import {
    checkJsonText,
    formatJsonText,
    jsonTextToValue,
    valueToJsonText,
} from '../../../lib/setting-json';
import type { PortalAppSettingValue } from '../../../model';

interface AppSettingJsonFieldProps {
    /** Действующее значение: JSON строкой либо null (не задано). */
    value: PortalAppSettingValue;
    onChange: (value: PortalAppSettingValue) => void;
    /** Отказ сервера по этой настройке при последнем сохранении. */
    serverError?: string | null;
}

/**
 * Значение-JSON настройки (`editor: 'json'`): поле на всю ширину
 * моноширинным шрифтом, высота — по содержимому, ошибка разбора видна
 * сразу, пока владелец печатает. «Форматировать» расставляет отступы;
 * пустое поле — сброс на значение по умолчанию. Формат с примером — в
 * описании настройки под полем.
 */
export const AppSettingJsonField = ({
    value,
    onChange,
    serverError,
}: AppSettingJsonFieldProps) => {
    const text = valueToJsonText(value);
    const check = checkJsonText(text);
    const formatted = formatJsonText(text);

    return (
        <div className="w-full space-y-1.5">
            <Textarea
                className="max-h-[60vh] min-h-20 w-full font-mono text-xs md:text-xs"
                spellCheck={false}
                aria-invalid={!!check.error || !!serverError}
                placeholder={APP_SETTINGS_TEXT.jsonPlaceholder}
                value={text}
                onChange={event => onChange(jsonTextToValue(event.target.value))}
            />
            <div className="flex flex-wrap items-center gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={formatted === null || formatted === text}
                    onClick={() => formatted !== null && onChange(formatted)}
                >
                    {APP_SETTINGS_TEXT.jsonFormat}
                </Button>
                {value !== null && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        title={APP_SETTINGS_TEXT.resetToDefault}
                        onClick={() => onChange(null)}
                    >
                        {APP_SETTINGS_TEXT.jsonReset}
                    </Button>
                )}
                {check.error && (
                    <span role="alert" className="text-xs text-destructive">
                        {check.error}
                    </span>
                )}
            </div>
            {serverError && (
                <p role="alert" className="text-xs text-destructive">
                    {serverError}
                </p>
            )}
        </div>
    );
};
