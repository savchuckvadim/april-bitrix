'use client';

import { groupCompositionMessages } from '../lib/composition-messages.util';
import type { CompositionMessagesData } from '../model/types';

export interface CompositionMessagesProps extends CompositionMessagesData {
    /** Подсказка комплекта без кнопок: окно пишет в черновик, а смена комплекта идёт мимо него */
    hint?: string | null;
}

/**
 * Что сказать менеджеру о составе: отказ последнего действия и ошибки состава
 * (красным), предупреждения-подсветка (жёлтым), автоправки (синим). Внизу
 * прилипает к низу прокрутки: появляясь, не сдвигает чекбоксы, при длинном
 * списке остаётся на виду. Для окон; экран «Комплект» — CompositionNoticeBar.
 */
export const CompositionMessages = ({ hint = null, ...messages }: CompositionMessagesProps) => {
    const { errors, warnings, autoFixes, empty } = groupCompositionMessages(messages);
    if (empty && !hint) return null;

    return (
        <div
            className="sticky bottom-0 z-10 flex flex-col gap-2 bg-card py-2 text-xs"
            aria-live="polite"
        >
            {errors.length ? (
                <div className="rounded-md bg-destructive/10 px-3 py-2 text-destructive">
                    {errors.map(violation => (
                        <div key={violation.code}>{violation.message}</div>
                    ))}
                </div>
            ) : null}
            {warnings.length || hint ? (
                <div className="rounded-md bg-warning/10 px-3 py-2 text-warning">
                    {hint ? <div>{hint}</div> : null}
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
