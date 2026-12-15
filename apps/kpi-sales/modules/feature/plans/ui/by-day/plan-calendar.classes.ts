/** Классы календаря планов (строки целиком — для Tailwind). */
export const PLAN_CALENDAR_CELL_CLASS = {
    base: 'border-l border-border/50 p-0 text-center text-xs tabular-nums',
    offDay: 'bg-muted/60 text-muted-foreground',
    absent: 'text-destructive',
    button: 'h-7 w-full min-w-7 cursor-pointer px-1 hover:bg-accent',
    overrideDot: 'ml-0.5 font-bold text-primary',
} as const;

/** Закреплённая колонка сотрудника — непрозрачный фон, как в таблицах отчёта. */
export const PLAN_CALENDAR_NAME_CLASS =
    'sticky left-0 z-10 max-w-48 truncate bg-popover py-1 pr-2 text-left text-xs';
