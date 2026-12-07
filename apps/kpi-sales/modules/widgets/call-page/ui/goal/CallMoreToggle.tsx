'use client';

import { CALL_GOAL_LAYOUT_TEXT } from '../../lib/call-goal-layout.texts';

const T = CALL_GOAL_LAYOUT_TEXT.more;

interface CallMoreToggleProps {
    /** Сколько спрятано; 0 — кнопки нет. */
    hidden: number;
    open: boolean;
    onToggle: () => void;
}

/** «ещё N» под коротким списком; раскрыто — «свернуть». Тем же видом, что «Показать в разговоре». */
export const CallMoreToggle = ({ hidden, open, onToggle }: CallMoreToggleProps) => {
    if (hidden === 0) return null;
    return (
        <button
            type="button"
            aria-expanded={open}
            className="cursor-pointer text-xs text-primary hover:underline"
            onClick={onToggle}
        >
            {open ? T.hide : T.show(hidden)}
        </button>
    );
};
