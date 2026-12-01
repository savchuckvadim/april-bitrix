'use client';

import { ChoiceChips } from '@workspace/april-ui/fields';
import { OFFER_DOCUMENT_FORMAT, type OfferDocumentFormat } from '../model/types';
import { useOfferPdfDocument } from '../model/OfferPdfDocumentContext';

const OPTIONS = [
    { value: OFFER_DOCUMENT_FORMAT.WORD, label: 'По Word-шаблону' },
    { value: OFFER_DOCUMENT_FORMAT.PDF, label: 'PDF из встроенного шаблона' },
];

/**
 * «Как собрать КП» в шапке экрана: КП по Word-шаблону пользователя или PDF из
 * встроенного. Стоит на месте заголовка экрана, без карточки и пояснения.
 */
export const OfferDocumentFormatSwitch = () => {
    const { format, setFormat } = useOfferPdfDocument();

    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-base font-semibold text-foreground">Как собрать КП</h1>
            <ChoiceChips
                options={OPTIONS}
                value={format}
                onChange={value => setFormat(value as OfferDocumentFormat)}
                ariaLabel="Формат коммерческого предложения"
            />
        </div>
    );
};
