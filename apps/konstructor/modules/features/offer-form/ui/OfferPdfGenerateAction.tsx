'use client';

import { OfferPdfGenerateButton, useOfferPdfDocument } from '@/modules/entities/offer-pdf';
import { usePresentationGate } from '../hooks/use-presentation-gate';
import { PresentationGateDialog } from './PresentationGateDialog';

/** «Сформировать PDF» с окном вопроса о презентации перед формированием. */
export const OfferPdfGenerateAction = () => {
    const { runGenerate } = useOfferPdfDocument();
    const gate = usePresentationGate(() => void runGenerate());

    return (
        <>
            <OfferPdfGenerateButton onGenerate={gate.start} />
            <PresentationGateDialog gate={gate} />
        </>
    );
};
