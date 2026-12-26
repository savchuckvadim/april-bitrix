import { cn } from '@workspace/ui/lib/utils';

/** Вид раздела в шапке: открытый выделен, остальные приглушены. */
export const navigationItemClass = (open: boolean): string =>
    cn(
        // Отступы уже, чем у кнопки: шесть разделов помещаются и на 1280 px.
        'px-2 has-[>svg]:px-2',
        open
            ? 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary'
            : 'text-muted-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground',
    );
