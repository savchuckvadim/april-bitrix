'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { runDocumentToDeal } from '@/modules/app/model/document-run.thunk';
import {
    generateOfferDocument,
    isRequisitesBlocker,
    offerDocumentActions,
    offerWordGenerateBlocker,
    selectOfferGenerate,
} from '@/modules/entities/offer-document';

/**
 * «Сформировать КП»: generate-multi, затем в Битриксе — уход в сделку
 * (документы придут в неё очередью, легаси window.top.location.replace);
 * вне Битрикса — ссылки на готовые файлы прямо на экране. Блокер формирования
 * включает обязательный тип клиента.
 */
export const useOfferGenerate = () => {
    const dispatch = useAppDispatch();
    const generate = useAppSelector(selectOfferGenerate);
    const blocker = useAppSelector(offerWordGenerateBlocker);

    // экран загрузки на всё время, повторное нажатие не запускает второй документ
    const run = () =>
        dispatch(runDocumentToDeal('Формирую КП…', () => dispatch(generateOfferDocument())));

    return {
        blocker,
        // блокер снимается на экране реквизитов: рядом с ним ссылка туда
        needsRequisites: isRequisitesBlocker(blocker),
        isGenerating: generate.status === 'generating',
        isDone: generate.status === 'done',
        isQueued: generate.status === 'done' && Boolean(generate.operationId),
        error: generate.status === 'error' ? generate.error : null,
        links: generate.links,
        warnings: generate.warnings,
        run,
        reset: () => dispatch(offerDocumentActions.generateReset()),
    };
};
