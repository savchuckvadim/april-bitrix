import {
    EVENT_STATUS_BADGE,
    type EventDeadlineStatus,
} from '@workspace/april-ui';
import type { EventTask } from '../types/event-task-type';

/** Цвет — только у того, что горит: спокойные сроки молчат. */
const STATUS_VIEW: Record<
    EventDeadlineStatus,
    { prefix: string; className: string }
> = {
    no: { prefix: '', className: 'text-muted-foreground' },
    almost: {
        prefix: `${EVENT_STATUS_BADGE.almost.label} · `,
        // Подсказка `color:` обязательна: без неё tailwind-merge примет класс
        // за размер шрифта и выкинет text-xs (см. tones.ts в april-ui).
        className:
            'font-medium text-[color:color-mix(in_oklab,var(--warning),var(--foreground)_35%)]',
    },
    yes: {
        prefix: `${EVENT_STATUS_BADGE.yes.label} · `,
        className: 'font-medium text-destructive',
    },
};

const WITHOUT_DEADLINE = {
    text: 'без срока',
    className: 'text-muted-foreground',
};

/** Срок задачи словами и цветом: «просрочен · 26 декабря 2026 14:00». */
export const getDeadlineView = ({
    deadline,
    isExpired,
}: Pick<EventTask, 'deadline' | 'isExpired'>) => {
    if (!deadline) return WITHOUT_DEADLINE;
    const { prefix, className } = STATUS_VIEW[isExpired];
    return { text: `${prefix}${deadline}`, className };
};
