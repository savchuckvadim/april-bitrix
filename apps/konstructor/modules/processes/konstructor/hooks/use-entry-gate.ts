'use client';

import { useEffect } from 'react';
import { useStore } from 'react-redux';
import { useAppDispatch, useAppSelector, type RootState } from '@/modules/app';
import { complectVariantActions } from '@/modules/entities/complect-variant';
import { reportEntryTarget } from '@/modules/app/lib/metrics/entry-shown';
import { useReload } from '@/modules/app/lib/hooks/app';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { useKonstructorNavigation } from '@/modules/shared/lib/routing';
import {
    selectEntryAutoOpenVariantId,
    selectEntryTarget,
} from '../model/entry.selectors';

/**
 * Вход в приложение: ждёт данные для решения и однократно уводит на нужный
 * экран (replace — «назад» не должен возвращать на пустой вход).
 */
export const useEntryGate = () => {
    const dispatch = useAppDispatch();
    const target = useAppSelector(selectEntryTarget);
    const autoOpenVariantId = useAppSelector(selectEntryAutoOpenVariantId);
    const store = useStore<RootState>();
    const nav = useKonstructorNavigation();
    const { reload } = useReload();

    useEffect(() => {
        nav.prefetch([
            ROUTE_KONSTRUCTOR.START,
            ROUTE_KONSTRUCTOR.VARIANTS,
            ROUTE_KONSTRUCTOR.DOCUMENT,
        ]);
    }, [nav]);

    useEffect(() => {
        reportEntryTarget(target);
    }, [target]);

    useEffect(() => {
        if (target === 'wait' || target === 'catalog-failed') return;
        // Вариант, совпавший со слепком сделки, открывается без выбора. Запись
        // поверх состояния не раскладывается: оно уже поднято из слепка сделки
        // и совпадает, ставится только указатель.
        // Указатель и настройки в сторе согласуются без запроса; уже открытый
        // вариант не трогаем (клик «Домой» не должен помечать превью устаревшим).
        if (
            target === ROUTE_KONSTRUCTOR.DOCUMENT &&
            autoOpenVariantId !== null &&
            store.getState().complectVariant.openVariantSmartId !== autoOpenVariantId
        ) {
            dispatch(complectVariantActions.autoOpenVariant(autoOpenVariantId));
        }
        nav.replace(target);
    }, [target, autoOpenVariantId, store, dispatch, nav]);

    return {
        isCatalogFailed: target === 'catalog-failed',
        reload,
    };
};
