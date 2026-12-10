'use client';

import * as React from 'react';
import { cn } from '@workspace/ui/lib/utils';
import {
    isCompleteTime,
    nextTimeDraft,
    parseTimeInput,
    typeTimeDigit,
} from '@workspace/ui/lib/time-input.util';

const DIGIT_KEY = /^\d$/;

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
 * клавиатуры, двоеточие ставится само (см. time-input.util). Каретка внутри
 * текста — перезапись цифры справа, каретка остаётся на месте. Полное
 * время применяется сразу; Enter и уход из поля дописывают неполное
 * (`11:3` → `11:03`) или откатывают к прежнему значению; Escape — откат.
 */
export const TimeQuickInput = ({
    value,
    onCommit,
    onRequestPicker,
    disabled,
    className,
}: TimeQuickInputProps) => {
    const [draft, setDraft] = React.useState(value);
    const [focused, setFocused] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement>(null);
    /** Каретка после набора — ставится, когда React уже записал текст. */
    const pendingCaret = React.useRef<number | null>(null);

    // Значение принадлежит родителю: выбор в окне, сброс формы — поле
    // показывает то, что пришло снаружи.
    React.useEffect(() => {
        setDraft(value);
    }, [value]);

    React.useLayoutEffect(() => {
        const caret = pendingCaret.current;
        if (caret === null || !inputRef.current) return;
        pendingCaret.current = null;
        inputRef.current.setSelectionRange(caret, caret);
    });

    /*
     * Escape с недонабранным временем — только откат черновика. Слушатель
     * на window в фазе захвата срабатывает раньше Radix (окно «Осталось
     * заполнить» слушает document) и не даёт закрыть диалог. Черновик не
     * менялся — слушателя нет, Escape закрывает диалог как обычно.
     */
    React.useEffect(() => {
        if (!focused || draft === value) return;
        const revertOnEscape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            setDraft(value);
        };
        window.addEventListener('keydown', revertOnEscape, true);
        return () =>
            window.removeEventListener('keydown', revertOnEscape, true);
    }, [focused, draft, value]);

    const apply = (time: string) => {
        setDraft(time);
        if (time !== value) onCommit(time);
    };

    const update = (next: string) => {
        if (isCompleteTime(next)) apply(next);
        else setDraft(next);
    };

    const commitOrRevert = () => {
        const parsed = parseTimeInput(draft);
        if (parsed) apply(parsed);
        else setDraft(value);
    };

    // Вставка, стирание, разделители, ввод с экранной клавиатуры без кода
    // клавиши. Цифры с клавиатуры идут через handleDigit.
    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        update(
            nextTimeDraft(draft, event.target.value, isDeletionEvent(event)),
        );
    };

    const handleDigit = (event: React.KeyboardEvent<HTMLInputElement>) => {
        event.preventDefault();
        const input = event.currentTarget;
        const edit = typeTimeDigit(
            draft,
            input.selectionStart ?? draft.length,
            input.selectionEnd ?? draft.length,
            event.key,
        );
        if (!edit) return;
        if (edit.value === draft) {
            // Текст тот же (цифру заменили на такую же) — рендера не будет.
            input.setSelectionRange(edit.caret, edit.caret);
            return;
        }
        pendingCaret.current = edit.caret;
        update(edit.value);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (
            DIGIT_KEY.test(event.key) &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
        ) {
            handleDigit(event);
            return;
        }
        if (event.key === 'Enter') {
            event.preventDefault();
            commitOrRevert();
            return;
        }
        if (event.key === 'ArrowDown' && onRequestPicker) {
            event.preventDefault();
            onRequestPicker();
        }
    };

    return (
        <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            aria-label="Время"
            placeholder="чч:мм"
            value={draft}
            disabled={disabled}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onBlur={() => {
                setFocused(false);
                commitOrRevert();
            }}
            onFocus={event => {
                setFocused(true);
                selectAllOnFocus(event);
            }}
            className={cn(
                'min-w-0 flex-1 bg-transparent tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
                className,
            )}
        />
    );
};
