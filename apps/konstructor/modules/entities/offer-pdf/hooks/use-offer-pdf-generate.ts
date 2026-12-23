'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import { runDocumentToDeal } from '@/modules/app/model/document-run.thunk';
import { isOfferPdfSavedToDeal, readOfferPdfResult } from '../lib/offer-pdf-result';
import { generateOfferPdf } from '../model/OfferPdfGenerateThunk';
import type { OfferPdfGenerateRequest, OfferPdfGenerateState } from '../model/types';

const INITIAL_GENERATE: OfferPdfGenerateState = { status: 'idle', result: null, error: null };

/** Подпись экрана загрузки, как у Word-КП (use-offer-generate) */
const GENERATE_BUSY_MESSAGE = 'Формирую КП…';

/**
 * «Сформировать PDF»: блокер (в том числе обязательный тип клиента) →
 * generateOfferPdf (подписант, слепок, номер счёта, файл). Успех — по ответу бэка.
 *
 * Запуск идёт тем же ходом, что у Word-потока (runDocumentToDeal): экран загрузки
 * на всё время, повторное нажатие ничего не запускает, в Битриксе после успеха
 * окно уходит в сделку; вне Битрикса результат остаётся на экране. Успехом для
 * ухода считается ответ с файлами, прикреплёнными к сделке (isOfferPdfSavedToDeal).
 */
export const useOfferPdfGenerate = (request: OfferPdfGenerateRequest | null, blocker: string | null) => {
    const dispatch = useAppDispatch();
    const [generate, setGenerate] = useState<OfferPdfGenerateState>(INITIAL_GENERATE);
    const requestRef = useRef(request);
    requestRef.current = request;
    const blockerRef = useRef(blocker);
    blockerRef.current = blocker;

    const run = useCallback(async (): Promise<boolean> => {
        const current = requestRef.current;
        if (!current || blockerRef.current) return false;
        setGenerate({ status: 'generating', result: null, error: null });
        const outcome = await dispatch(generateOfferPdf(current));
        if (outcome.status === 'error') {
            setGenerate({ status: 'error', result: null, error: outcome.error });
            return false;
        }
        setGenerate({ status: 'done', result: outcome.result, error: null });
        // файлы не легли в сделку: уходить из конструктора нельзя, ссылки и причина остаются на экране
        return isOfferPdfSavedToDeal(outcome.result);
    }, [dispatch]);

    const runToDeal = useCallback(
        () => dispatch(runDocumentToDeal(GENERATE_BUSY_MESSAGE, run)),
        [dispatch, run],
    );

    const reset = useCallback(() => setGenerate(INITIAL_GENERATE), []);

    // ссылки и предупреждения для экрана; пока ответа нет — null
    const outcome = useMemo(() => (generate.result ? readOfferPdfResult(generate.result) : null), [generate.result]);

    return { generate, outcome, run: runToDeal, reset };
};
