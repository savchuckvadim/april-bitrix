import {
    CheckCircle2,
    CircleDashed,
    Loader2,
    XCircle,
    type LucideIcon,
} from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';
import type { ComponentRow, ComponentTone } from '../../lib/component-status';

const TONE_ICON: Record<
    ComponentTone,
    { Icon: LucideIcon; className: string }
> = {
    done: { Icon: CheckCircle2, className: 'text-success' },
    progress: { Icon: Loader2, className: 'animate-spin text-primary' },
    failed: { Icon: XCircle, className: 'text-destructive' },
    waiting: { Icon: CircleDashed, className: 'text-muted-foreground' },
};

/** Строка «что стоит»: значок, название и состояние словами. */
export const ComponentStatusRow = ({
    title,
    tone,
    label,
}: Omit<ComponentRow, 'key'>) => {
    const { Icon, className } = TONE_ICON[tone];
    return (
        <li className="flex items-start gap-2 text-sm">
            <Icon
                aria-hidden
                className={cn('mt-0.5 size-4 shrink-0', className)}
            />
            <span>
                {title} <span className="text-muted-foreground">— {label}</span>
            </span>
        </li>
    );
};
