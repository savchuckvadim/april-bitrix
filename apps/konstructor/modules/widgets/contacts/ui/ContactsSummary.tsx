'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { Badge } from '@workspace/ui/components/badge';

export interface ContactsSummaryProps {
    countText: string;
    /** «в сделке 4», «в компании 6»… */
    sourceParts: string[];
    /** Чего не хватает: «без телефона 2». Пусто, если заполнено всё. */
    gapParts: string[];
    /** Контакты, скрытые правами Битрикса. */
    hiddenText: string | null;
}

/** Сводка по контактам: сколько, откуда и чего не хватает. */
export const ContactsSummary = ({ countText, sourceParts, gapParts, hiddenText }: ContactsSummaryProps) => {
    const warnings = [
        gapParts.length ? `Не заполнено: ${gapParts.join(', ')}.` : null,
        hiddenText ? `${hiddenText}.` : null,
    ].filter((message): message is string => message !== null);

    return (
        <SectionCard
            title={countText}
            tone="complect"
            density="compact"
            state={warnings.length ? 'warning' : undefined}
            message={warnings.length ? warnings.join(' ') : null}
        >
            <div className="flex flex-wrap items-center gap-2">
                {sourceParts.map(part => (
                    <Badge key={part} variant="outline">
                        {part}
                    </Badge>
                ))}
            </div>
        </SectionCard>
    );
};
