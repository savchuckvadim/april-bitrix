'use client';

import type { ReactNode } from 'react';
import { OfferPdfLetterCard } from './letter/OfferPdfLetterCard';
import { OfferPdfSettingsCard } from './settings/OfferPdfSettingsCard';

export interface OfferPdfTemplateCardProps {
    /** «Кому» для карточки письма */
    letterRecipient?: ReactNode;
}

/** Встроенный PDF-шаблон: стиль с гаммой, настройки документа и письмо с «Кому». */
export const OfferPdfTemplateCard = ({ letterRecipient }: OfferPdfTemplateCardProps) => (
    <>
        <OfferPdfSettingsCard />
        <OfferPdfLetterCard recipient={letterRecipient} />
    </>
);
