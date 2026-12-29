import { Minus, ThumbsDown, ThumbsUp, type LucideIcon } from 'lucide-react';
import type { Tone } from '@workspace/april-ui/tones';
import { BX_TASK_MARK } from '@workspace/bx/src/type/bitrix-type';

interface MarkView {
    text: string;
    tone: Tone;
    Icon: LucideIcon;
}

const MARK_VIEW: Partial<Record<BX_TASK_MARK, MarkView>> = {
    [BX_TASK_MARK.GOOD]: {
        text: 'Положительная',
        tone: 'success',
        Icon: ThumbsUp,
    },
    [BX_TASK_MARK.BAD]: {
        text: 'Отрицательная',
        tone: 'destructive',
        Icon: ThumbsDown,
    },
};

const NO_MARK_VIEW: MarkView = {
    text: 'Не оценено',
    tone: 'neutral',
    Icon: Minus,
};

export const getMarkView = (mark: BX_TASK_MARK | null): MarkView =>
    MARK_VIEW[mark] ?? NO_MARK_VIEW;
