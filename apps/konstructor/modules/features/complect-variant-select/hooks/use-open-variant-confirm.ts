'use client';

import { useState } from 'react';
import { useStore } from 'react-redux';
import type { RootState } from '@/modules/app/model/store';
import type { ComplectVariantRecordDto, VariantConfirm } from '@/modules/entities/complect-variant';
import { selectOpenVariantConfirm } from '../model/open-variant.selectors';

interface PendingOpen {
    confirm: VariantConfirm;
    action: () => void;
}

/**
 * Вопрос перед открытием варианта: в следующем периоде отдела сервиса он встанет на
 * место сборки, которой нет ни в одном варианте. Терять нечего — действие
 * выполняется сразу. Окно рисует VariantConfirmDialog.
 */
export const useOpenVariantConfirm = () => {
    const store = useStore<RootState>();
    const [pending, setPending] = useState<PendingOpen | null>(null);
    const close = () => setPending(null);

    return {
        run: (record: ComplectVariantRecordDto, action: () => void) => {
            const confirm = selectOpenVariantConfirm(store.getState(), record);
            if (confirm) setPending({ confirm, action });
            else action();
        },
        dialog: {
            confirm: pending?.confirm ?? null,
            onConfirm: () => {
                close();
                pending?.action();
            },
            onCancel: close,
        },
    };
};
