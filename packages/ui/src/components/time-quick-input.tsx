'use client';

import * as React from 'react';
import { cn } from '@workspace/ui/lib/utils';
import {
    isCompleteTime,
    nextTimeDraft,
    parseTimeInput,
} from '@workspace/ui/lib/time-input.util';

export interface TimeQuickInputProps {
    /** Текущее время `ЧЧ:ММ` (или пусто). */
    value: string;
    /** Набрано корректное полное время — применить. */
    onCommit: (time: string) => void;
    /** ↓ / Alt+↓ — открыть окно выбора времени. */
    onRequestPicker?: () => void;
    disabled?: boolean;
    className?: string;
}

/** Стирание — по типу события ввода: длина строки тут не показатель. */
export const isDeletionEvent = (
    event: React.ChangeEvent<HTMLInputElement>,
): boolean => {
    const native = event.nativeEvent;
    return (
        typeof InputEvent !== 'undefined' &&
        native instanceof InputEvent &&
        native.inputType.startsWith('delete')
    );
};

/**
 * Щелчок по полю — и сразу печатаешь поверх: текст выделяется целиком
 * (иначе цифры дописались бы к старому времени и маска их отбросила).
 * Через кадр — иначе отпускание мыши снимает выделение.
 */
export const selectAllOnFocus = (
    event: React.FocusEvent<HTMLInputElement>,
): void => {
    const input = event.currentTarget;
    requestAnimationFrame(() => input.select());
};

/**
 * Поле времени, в которое сразу печатают: щелчок/фокус — ввод с
 * клавиатуры, двоеточие ставится само (см. time-input.util). Полное время
 * применяется сразу; Enter и уход из поля дописывают неполное (`11:3` →
 * `11:03`) или откатывают к прежнему значению; Escape — откат.
 */
export const TimeQuickInput = ({
    value,
    onCommit,
    onRequestPicker,
    disabled,
    className,
}: TimeQuickInputProps) => {
    const [draft, setDraft] = React.useState(value);

    // Значение принадлежит родителю: выбор в окне, сброс формы — поле
    // показывает то, что пришло снаружи.
    React.useEffect(() => {
        setDraft(value);
    }, [value]);

    const apply = (time: string) => {
        setDraft(time);
        if (time !== value) onCommit(time);
    };

    const commitOrRevert = () => {
        const parsed = parseTimeInput(draft);
        if (parsed) apply(parsed);
        else setDraft(value);
    };

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const next = nextTimeDraft(
            draft,
            event.target.value,
            isDeletionEvent(event),
        );
        if (isCompleteTime(next)) apply(next);
        else setDraft(next);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            commitOrRevert();
            return;
        }
        if (event.key === 'Escape') {
            setDraft(value);
            return;
        }
        if (event.key === 'ArrowDown' && onRequestPicker) {
            event.preventDefault();
            onRequestPicker();
        }
    };

    return (
        <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            aria-label="Время"
            placeholder="чч:мм"
            value={draft}
            disabled={disabled}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onBlur={commitOrRevert}
            onFocus={selectAllOnFocus}
            className={cn(
                'min-w-0 flex-1 bg-transparent tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
                className,
            )}
        />
    );
};
