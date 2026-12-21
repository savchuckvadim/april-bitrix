'use client';

import { useEffect, useMemo, useState } from 'react';
import { groupCompositionMessages } from '../lib/composition-messages.util';
import { buildNoticeBar } from '../lib/notice-bar.util';
import type { CompositionMessagesData } from '../model/types';
import type { useComplectFitHint } from './use-complect-fit-hint';

/**
 * Оповещения экрана одной строкой; раскрытие списка не влияет на раскладку
 * (всплывающий слой). «Выбрать» и «Оставить» подсказки комплекта закрывают список.
 */
export const useNoticeBar = (
    messages: CompositionMessagesData,
    fit: ReturnType<typeof useComplectFitHint>,
) => {
    const [open, setOpen] = useState(false);
    const model = useMemo(
        () => buildNoticeBar(groupCompositionMessages(messages), fit.text),
        [messages, fit.text],
    );

    // сообщения исчезли — раскрытый список закрывается, а не ждёт следующего появления
    useEffect(() => {
        if (!model.lead) setOpen(false);
    }, [model.lead]);

    return {
        ...model,
        open,
        setOpen,
        fitHint: fit.hint,
        acceptFit: () => {
            fit.accept();
            setOpen(false);
        },
        keepFit: () => {
            fit.keep();
            setOpen(false);
        },
    };
};
