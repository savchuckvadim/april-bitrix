'use client';

import type { ReactNode } from 'react';
import { Card, CardContent, CardFooter } from '@workspace/ui/components/card';
import {
    Collapsible,
    CollapsibleContent,
} from '@workspace/ui/components/collapsible';
import { cn } from '@workspace/ui/lib/utils';
import { TONE_BORDER, type Tone, type ToneState } from '../../lib/tones';
import { GlassCard } from '../../shared/ui/Glass/GlassCard';
import { SectionCardHeader } from './SectionCardHeader';

export type SectionCardSurface = 'solid' | 'glass' | 'liquid';

export interface SectionCardProps {
    title?: ReactNode;
    description?: ReactNode;
    /** Правый слот шапки: свитчи, бэйджи, кнопки. */
    actions?: ReactNode;
    /**
     * Длинный ряд действий на узком экране: ниже md он уходит на свою строку под
     * заголовком и переносится внутри неё, вместо того чтобы выпирать за
     * карточку. От md раскладка шапки прежняя.
     */
    wrapActions?: boolean;
    /**
     * Цвет заголовка и акцентной кромки. `event` наследуется от ближайшего
     * контейнера с data-event-type через реактивный токен --event-current,
     * поэтому смена типа события перекрашивает секцию сама.
     */
    tone?: Tone;
    /** Акцентная левая кромка в цвет tone. */
    accent?: boolean;
    /** Состояние секции: красит рамку и текст message. */
    state?: ToneState;
    /** Подпись под контентом в цвет состояния: ошибка валидации, предупреждение. */
    message?: ReactNode;
    collapsible?: boolean;
    /** Начальное состояние в неконтролируемом режиме. */
    defaultOpen?: boolean;
    /** Контролируемый режим — вместе с onOpenChange. */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /**
     * Поверхность карточки:
     * - `solid` — обычная непрозрачная карточка;
     * - `glass` — полупрозрачная подложка с блюром (дёшево, работает везде);
     * - `liquid` — «жидкое стекло» с рефракцией фона как у iOS (reactbits
     *   GlassSurface, Chromium; в Safari/Firefox автоматический откат).
     *
     * Оба стеклянных варианта подчиняются общему выключателю (data-glass
     * на <html>): выключили — карточка становится обычной, а тяжёлый
     * GlassSurface вообще не рендерится.
     *
     * Стекло требует фона под собой — на странице должен быть GlassAmbient
     * или иная подложка, иначе размывать нечего.
     */
    surface?: SectionCardSurface;
    /**
     * `compact` — плотный режим для карточек-спутников во фрейме Битрикса.
     * Плотный, но не тесный: на шаг просторнее, чем было, иначе карточки
     * читаются как сплошная стена.
     */
    density?: 'comfortable' | 'compact';
    footer?: ReactNode;
    className?: string;
    contentClassName?: string;
    children: ReactNode;
}

const STATE_BORDER: Record<ToneState, string> = {
    default: '',
    disabled: '',
    warning: 'border-warning',
    error: 'border-destructive',
};

/**
 * Метки для оформления по чертам темы (theme-traits.css): у новых схем CSS
 * гасит рамку карточки и цветную кромку, но рамку состояния (ошибка,
 * внимание) оставляет — это смысл, а не украшение. Атрибуты, а не проп из
 * хука: так карточка ведёт себя одинаково во всех приложениях и без
 * мигания до гидратации.
 */
const traitMarks = (accent: boolean, state: ToneState) => {
    const hasStateBorder = state === 'warning' || state === 'error';
    return {
        'data-accent-edge': accent
            ? hasStateBorder
                ? 'state'
                : 'tone'
            : undefined,
        'data-card-state': hasStateBorder ? state : undefined,
    };
};

const STATE_MESSAGE: Record<ToneState, string> = {
    default: 'text-muted-foreground',
    disabled: 'text-muted-foreground',
    warning: 'text-warning',
    error: 'text-destructive',
};

/**
 * Карточка-секция — ЕДИНСТВЕННАЯ карточка для приложений монорепы.
 *
 * До неё связка `<Card><CardHeader><CardTitle className="text-base">` была
 * скопирована руками по 189 файлам, а строка ошибки, левая кромка и
 * раскрывашка писались заново в каждой секции. Теперь вид карточек правится
 * в одном месте.
 *
 * Сырой shadcn `Card*` в приложениях использовать не нужно — он примитив
 * этого компонента.
 */
export const SectionCard = ({
    title,
    description,
    actions,
    wrapActions = false,
    tone = 'neutral',
    accent = false,
    state = 'default',
    message,
    collapsible = false,
    defaultOpen = true,
    open,
    onOpenChange,
    surface = 'solid',
    density = 'comfortable',
    footer,
    className,
    contentClassName,
    children,
}: SectionCardProps) => {
    const compact = density === 'compact';
    const isDisabled = state === 'disabled';
    const isLiquid = surface === 'liquid';

    const shellClassName = cn(
        compact && 'gap-4 py-4',
        // .glass несёт свои фон/рамку/тень — карточные гасим, иначе сквозь
        // непрозрачный bg-card ничего не будет видно.
        surface === 'glass' && 'glass border-transparent bg-transparent',
        accent && cn('border-l-4', TONE_BORDER[tone]),
        STATE_BORDER[state],
        isDisabled && 'pointer-events-none opacity-60',
        className,
    );

    const body = (
        <>
            <CardContent
                className={cn(
                    compact ? 'space-y-2 px-4' : 'space-y-3',
                    contentClassName,
                )}
            >
                {children}
                {message && (
                    <p className={cn('text-sm', STATE_MESSAGE[state])}>
                        {message}
                    </p>
                )}
            </CardContent>
            {footer && (
                <CardFooter className={cn(compact && 'px-4')}>
                    {footer}
                </CardFooter>
            )}
        </>
    );

    const hasHeader = Boolean(title || description || actions);

    const header = hasHeader ? (
        <SectionCardHeader
            title={title}
            description={description}
            actions={actions}
            tone={tone}
            collapsible={collapsible}
            compact={compact}
            wrapActions={wrapActions}
        />
    ) : null;

    // Контролируемый режим включаем только когда open реально передан:
    // Radix различает undefined и false, иначе секция залипнет закрытой.
    const collapsibleProps = open === undefined ? { defaultOpen } : { open };

    const inner = collapsible ? (
        // Collapsible — лишний div между Card и header/body: без своей
        // колонки с gap он «съедал» flex-gap карточки, и заголовок прилипал
        // к контенту. Повторяем раскладку Card на самом Collapsible.
        <Collapsible
            {...collapsibleProps}
            onOpenChange={onOpenChange}
            className={cn('flex min-h-0 flex-col', compact ? 'gap-4' : 'gap-6')}
        >
            {header}
            {/*
             * `py-1 -my-1` — запас под focus-ring полей внутри карточки:
             * кольцо это box-shadow, и `overflow-hidden` (он же механизм
             * раскрытия) срезал его сверху и снизу. Отрицательный margin
             * возвращает габариты: Radix меряет height, в которую свои margin
             * не входят, поэтому высота раскрытия остаётся прежней.
             *
             * Анимация именно `collapsible`, а не `accordion`: переменную
             * высоты Collapsible отдаёт под своим именем, и с accordion-*
             * раскрытие деградировало в мгновенный скачок.
             */}
            <CollapsibleContent className="overflow-hidden py-1 -my-1 data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
                {body}
            </CollapsibleContent>
        </Collapsible>
    ) : (
        <>
            {header}
            {body}
        </>
    );

    // liquid рисуется не карточным div'ом, а GlassSurface — поэтому раскладку
    // Card (колонка + отступы) повторяем классами. CardHeader/CardContent
    // самодостаточны и от контекста Card не зависят.
    if (isLiquid) {
        return (
            <GlassCard
                intensity="liquid"
                aria-disabled={isDisabled || undefined}
                {...traitMarks(accent, state)}
                className={cn(
                    'flex flex-col rounded-xl',
                    compact ? 'gap-4 py-4' : 'gap-6 py-6',
                    accent && cn('border-l-4', TONE_BORDER[tone]),
                    STATE_BORDER[state],
                    isDisabled && 'pointer-events-none opacity-60',
                    className,
                )}
            >
                {inner}
            </GlassCard>
        );
    }

    return (
        <Card
            className={shellClassName}
            aria-disabled={isDisabled || undefined}
            {...traitMarks(accent, state)}
        >
            {inner}
        </Card>
    );
};
