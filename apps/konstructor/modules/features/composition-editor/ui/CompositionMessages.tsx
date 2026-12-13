'use client';

import { cn } from '@workspace/ui/lib/utils';
import { groupCompositionMessages } from '../lib/composition-messages.util';
import type { CompositionMessagesData, CompositionMessagesPlacement } from '../model/types';

export interface CompositionMessagesProps extends CompositionMessagesData {
    /**
     * `bottom` (по умолчанию) — под списком блоков, прилипает к низу прокрутки;
     * `top` — над списком блоков, обычным элементом потока.
     */
    placement?: CompositionMessagesPlacement;
}

/**
 * Что сказать менеджеру о составе: отказ последнего действия и ошибки состава
 * (красным), предупреждения-подсветка (жёлтым), автоправки (синим). Внизу
 * прилипает к низу прокрутки: появляясь, не сдвигает чекбоксы, при длинном
 * списке остаётся на виду. Сверху стоит в потоке между выбором комплекта и
 * блоками, на виду сразу под шапкой наполнения.
 */
export const CompositionMessages = ({ placement = 'bottom', ...messages }: CompositionMessagesProps) => {
    const { errors, warnings, autoFixes, empty } = groupCompositionMessages(messages);
    if (empty) return null;

    return (
        <div
            className={cn(
                'flex flex-col gap-2 text-xs',
                placement === 'bottom' && 'sticky bottom-0 z-10 bg-card py-2',
            )}
            aria-live="polite"
        >
            {errors.length ? (
                <div className="rounded-md bg-destructive/10 px-3 py-2 text-destructive">
                    {errors.map(violation => (
                        <div key={violation.code}>{violation.message}</div>
                    ))}
                </div>
            ) : null}
            {warnings.length ? (
                <div className="rounded-md bg-warning/10 px-3 py-2 text-warning">
                    {warnings.map(violation => (
                        <div key={violation.code}>{violation.message}</div>
                    ))}
                </div>
            ) : null}
            {autoFixes.length ? (
                <div className="rounded-md bg-info/10 px-3 py-2 text-info">
                    {autoFixes.map(fix => (
                        <div key={fix}>{fix}</div>
                    ))}
                </div>
            ) : null}
        </div>
    );
};
