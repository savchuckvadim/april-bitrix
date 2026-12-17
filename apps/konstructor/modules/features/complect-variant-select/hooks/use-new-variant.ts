'use client';

import { useState } from 'react';
import { useStore } from 'react-redux';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import type { RootState } from '@/modules/app/model/store';
import type { NewVariantConfirm } from '@/modules/entities/complect-variant';
import { selectVariantsBusy, startNewVariant } from '@/modules/entities/complect-variant';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import { selectNewVariantConfirm } from '../model/new-variant.selectors';
import { selectVariantsAvailable } from '../model/variants-availability.selectors';

/**
 * «Новый вариант»: подтверждение (если есть что терять), сброс сборки с
 * сохранением региона и налога и переход на «Параметры». Сам порядок действий
 * живёт в thunk startNewVariant; здесь то, что видит менеджер.
 */
export const useNewVariant = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const isAvailable = useAppSelector(selectVariantsAvailable);
    const isBusy = useAppSelector(selectVariantsBusy);
    // список вариантов загружен и слепок сделки разобран: иначе сброс сборки
    // оставил бы её без варианта (список упал) или стёр бы не поднятое
    const isReady = useAppSelector(
        state =>
            state.complectVariant.status === 'ready' &&
            (state.snapshot.status === 'restored' || state.snapshot.status === 'none'),
    );
    const store = useStore<RootState>();
    const [confirm, setConfirm] = useState<NewVariantConfirm | null>(null);

    const run = async () => {
        setConfirm(null);
        const result = await dispatch(startNewVariant());
        if (result.ok) {
            nav.to(ROUTE_KONSTRUCTOR.PARAMS);
            return;
        }
        toast.error(result.message);
    };

    return {
        isAvailable,
        isBusy,
        isReady,
        request: () => {
            const needed = selectNewVariantConfirm(store.getState());
            if (needed) {
                setConfirm(needed);
                return;
            }
            void run();
        },
        dialog: {
            open: confirm !== null,
            confirm,
            onConfirm: () => void run(),
            onCancel: () => setConfirm(null),
        },
    };
};

/** Данные и действия «Нового варианта» для кнопки и окна подтверждения. */
export type NewVariantState = ReturnType<typeof useNewVariant>;
