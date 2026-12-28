import { cn } from '@workspace/ui/lib/utils';

export interface AlertRadarProps {
    className?: string;
}

const RING_CLASS =
    'absolute -inset-0.5 animate-ping rounded-full border-2 border-current [animation-duration:1.6s] motion-reduce:hidden';

/**
 * Точка-локатор: от неё одно за другим расходятся два кольца. Цвет берёт у
 * текста вокруг. Для ошибок, которые нельзя пропустить взглядом; при
 * отключённых в системе анимациях остаётся точка.
 */
export const AlertRadar = ({ className }: AlertRadarProps) => (
    <span aria-hidden className={cn('relative inline-flex size-2.5 shrink-0', className)}>
        <span className={RING_CLASS} />
        <span className={cn(RING_CLASS, '[animation-delay:0.8s]')} />
        <span className="relative size-2.5 rounded-full bg-current" />
    </span>
);
