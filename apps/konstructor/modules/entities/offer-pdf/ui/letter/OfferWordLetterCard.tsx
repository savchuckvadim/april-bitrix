'use client';

import type { ReactNode } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { LETTER_CARD_TITLE, LETTER_WORD_DESCRIPTION, LETTER_WORD_NOTE } from '../../lib/offer-letter-texts';
import { useLetterToggle } from './hooks/use-letter-toggle';
import { OfferLetterToggle } from './OfferLetterToggle';

export interface OfferWordLetterCardProps {
    /** «Кому»: виден, пока письмо включено; без письма этих частей в КП нет */
    recipient?: ReactNode;
}

/** Письмо в Word-КП: переключатель «с письмом / без», «Кому»; текст письма живёт в шаблоне */
export const OfferWordLetterCard = ({ recipient }: OfferWordLetterCardProps) => {
    const { withLetter } = useLetterToggle();
    return (
        <SectionCard
            title={LETTER_CARD_TITLE}
            description={LETTER_WORD_DESCRIPTION}
            tone="complect"
            density="compact"
            actions={<OfferLetterToggle />}
        >
            <div className="flex flex-col gap-3">
                {withLetter ? recipient : null}
                <p className="text-xs text-muted-foreground">{LETTER_WORD_NOTE}</p>
            </div>
        </SectionCard>
    );
};
