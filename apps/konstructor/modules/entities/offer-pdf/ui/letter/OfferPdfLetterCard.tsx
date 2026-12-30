'use client';

import type { ReactNode } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { LETTER_CARD_TITLE, LETTER_MARKUP_HINT } from '../../lib/offer-letter-texts';
import { PictureTextField } from '../text-pictures/PictureTextField';
import { useLetterCard } from './hooks/use-letter-card';
import { OfferLetterToggle } from './OfferLetterToggle';

export interface OfferPdfLetterCardProps {
    /** «Кому»: стоит первым в карточке; письмо выключено — карточка свёрнута, этих частей в КП нет */
    recipient?: ReactNode;
}

/**
 * Сопроводительное письмо: «Кому», обращение и текст; пустые поля заполнит
 * шаблон. Переключатель в шапке отключает письмо совсем: карточка
 * сворачивается, письма, получателя и подписи под письмом в КП нет.
 */
export const OfferPdfLetterCard = ({ recipient }: OfferPdfLetterCardProps) => {
    const { letter, setLetter, description, open, setOpen } = useLetterCard();
    return (
        <SectionCard
            title={LETTER_CARD_TITLE}
            description={description}
            tone="complect"
            density="compact"
            collapsible
            open={open}
            onOpenChange={setOpen}
            actions={<OfferLetterToggle />}
        >
            <div className="flex flex-col gap-3">
                {recipient}
                <PictureTextField
                    id="offer-pdf-appeal"
                    label="Обращение"
                    value={letter.appeal}
                    onCommit={appeal => setLetter({ appeal })}
                    placeholder="Уважаемый Иван Иванович!"
                    maxLength={200}
                />
                <PictureTextField
                    id="offer-pdf-letter"
                    label="Текст письма"
                    value={letter.text}
                    onCommit={text => setLetter({ text })}
                    rows={6}
                    maxLength={5000}
                    placeholder="Пусто — письмо портала. Абзацы — с новой строки"
                    hint={LETTER_MARKUP_HINT}
                />
            </div>
        </SectionCard>
    );
};
