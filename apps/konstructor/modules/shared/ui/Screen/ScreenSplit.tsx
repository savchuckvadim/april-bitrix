import type { ReactNode } from 'react';
import { cn } from '@workspace/ui/lib/utils';

export type ScreenSplitMainWidth = 'fluid' | 'content';

export interface ScreenSplitProps {
    /** Правая колонка: саммари с главным действием экрана. */
    aside: ReactNode;
    /**
     * `fluid` — основная колонка тянется на всю ширину (наполнение);
     * `content` — держит ширину карточек (таблица цен): карточки товара не
     * расползаются на широком мониторе, пара колонок центруется.
     */
    mainWidth?: ScreenSplitMainWidth;
    children: ReactNode;
}

const GRID_CLASS: Record<ScreenSplitMainWidth, string> = {
    fluid: 'lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]',
    content:
        'lg:grid-cols-[minmax(0,64rem)_20rem] lg:justify-center xl:grid-cols-[minmax(0,64rem)_24rem]',
};

/**
 * Колонка итога. Липнет под степпером (top-16) и не выше видимой области: от
 * высоты окна отнимаются верхний отступ липкости (16 шагов шкалы отступов) и
 * запас снизу (4 шага). Выше этого высоту съедает прокрутка внутри колонки, а
 * низ карточки итога (кнопка) липнет к низу колонки и остаётся на виду.
 * Отступ p-1 с обратным -m-1 оставляет место кольцам фокуса и теням карточек:
 * overflow обрезал бы их по краю колонки.
 */
const ASIDE_CLASS = cn(
    'flex flex-col gap-4',
    'lg:sticky lg:top-16 lg:max-h-[calc(100vh_-_var(--spacing)*20)] lg:overflow-y-auto lg:overscroll-contain',
    'lg:-m-1 lg:p-1',
    // низ карточки (shadcn CardFooter) с кнопками отправки и перехода
    'lg:[&_[data-slot=card-footer]]:sticky lg:[&_[data-slot=card-footer]]:bottom-1 lg:[&_[data-slot=card-footer]]:bg-card',
);

/**
 * Основная колонка + саммари справа (легаси Konstructor: main 3fr / result 1fr).
 * Саммари липнет под степпером: список может уходить далеко вниз, а итог и
 * кнопка перехода остаются на месте даже в низком окне фрейма: колонка не выше
 * окна и прокручивается сама, кнопка в низу карточки всегда видна. На узком
 * экране саммари — под основным, без ограничения высоты.
 */
export const ScreenSplit = ({
    aside,
    mainWidth = 'fluid',
    children,
}: ScreenSplitProps) => (
    <div className={cn('grid items-start gap-6', GRID_CLASS[mainWidth])}>
        <div className="flex min-w-0 flex-col gap-6">{children}</div>
        <aside className={ASIDE_CLASS}>{aside}</aside>
    </div>
);
