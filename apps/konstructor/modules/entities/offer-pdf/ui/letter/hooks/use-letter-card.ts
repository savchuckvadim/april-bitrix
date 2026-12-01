'use client';

import { useCallback, useState } from 'react';
import { LETTER_CARD_DESCRIPTION, LETTER_OFF_DESCRIPTION } from '../../../lib/offer-letter-texts';
import { useOfferPdfDocument } from '../../../model/OfferPdfDocumentContext';

/**
 * Карточка письма: открыта, пока письмо включено (в ней «Кому»), менеджер
 * может свернуть её сам; письмо выключено — карточка свёрнута и не
 * раскрывается, пока его не включат.
 */
export const useLetterCard = () => {
    const { letter, setLetter, settings } = useOfferPdfDocument();
    const { withLetter } = settings;
    const [userOpen, setUserOpen] = useState(true);

    const setOpen = useCallback(
        (next: boolean) => {
            if (withLetter) setUserOpen(next);
        },
        [withLetter],
    );

    return {
        letter,
        setLetter,
        withLetter,
        open: withLetter && userOpen,
        setOpen,
        description: withLetter ? LETTER_CARD_DESCRIPTION : LETTER_OFF_DESCRIPTION,
    };
};
