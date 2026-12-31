'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from 'react-redux';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import type { RootState } from '@/modules/app/model/store';
import { isSameBuild } from '@/modules/entities/complect-variant';
import { setDealProvider } from '@/modules/entities/provider';
import { findMainRow, rowSetActions } from '@/modules/entities/row-set';
import { selectIsPeriodSwitching } from '@/modules/entities/service-offer';
import { selectSnapshotStatus } from '@/modules/entities/snapshot';
import { hasIssueBaseline } from '../lib/express-baseline.util';
import { buildOwnerOf, needsRevertOnLeave, type OwnedBuild } from '../lib/leave-revert.util';
import { leaveRevertText } from '../lib/leave-revert-text.util';
import { selectHasVariantSmart } from '../model/invoice-issue.selectors';

/**
 * Сборка на момент открытия формы: с неё менеджер правит строки, к ней возвращает
 * «Отменить изменения». Хранит и поставщика с налогом: смена поставщика
 * пересчитывает цены, и откат начинается с неё.
 */
export interface IssueBaseline extends OwnedBuild {
    providerId: string | null;
    withTax: boolean;
}

const liveBuildOf = ({ rowSet, complectVariant }: RootState): OwnedBuild => ({
    regionCode: rowSet.context.regionCode,
    general: rowSet.general,
    alternative: rowSet.alternative,
    owner: buildOwnerOf(complectVariant),
});

/**
 * Сборки у сделки нет — null. На открытии строка экспресс-счёта сборкой не
 * считается (`atOpen`); записанная (commit) — считается: правки стали частью
 * сделки, и откат при уходе начинается с неё.
 */
const captureBuild = (state: RootState, atOpen: boolean): IssueBaseline | null => {
    const live = liveBuildOf(state);
    const hasMainRow = Boolean(findMainRow(live.general));
    const isBaseline = atOpen ? hasIssueBaseline({ isExpressActive: state.app.expressInvoice, hasMainRow }) : hasMainRow;
    if (!isBaseline) return null;
    return {
        ...live,
        providerId: state.documentProvider.current?.id ?? null,
        withTax: state.rowSet.context.withTax,
    };
};

type Guard = 'flight' | 'done' | null;

/**
 * Сборка при открытии формы и отличие от неё. Базовая сборка снимается один раз,
 * когда загружены слепок, список вариантов с их стадиями и поставщик и не идёт
 * сохранение сделки. Уход со страницы без счёта возвращает правки к базовой
 * сборке (кроме плана first: в пустой сделке строки формы и есть сборка сделки)
 * и говорит об этом тостом; вернулся и поставщик — тост его называет. Пока запрос счёта в полёте или счёт выдан, откат не
 * делается; если экран ушёл раньше ответа, откат выполняет `finishFlight`.
 * Пока экспресс-счёт не закончен (флаг в сторе), базовой сборки нет: строку
 * собрал его первый шаг, и форма ведёт себя как быстрый счёт в пустой сделке
 * (hasIssueBaseline). Это верно и для формы, открытой из вкладки «Счета».
 */
export const useIssueBaseline = () => {
    const dispatch = useAppDispatch();
    const store = useStore<RootState>();
    const snapshotStatus = useAppSelector(selectSnapshotStatus);
    const dealId = useAppSelector(state => state.app.dealId);
    const variantStatus = useAppSelector(state => state.complectVariant.status);
    const stagesStatus = useAppSelector(state => state.complectVariant.itemsStatus);
    // стадии нужны только для сопоставления: открытого варианта нет, а записи есть
    const needsStages = useAppSelector(
        state =>
            state.complectVariant.openVariantSmartId === null &&
            state.complectVariant.records.length > 0 &&
            !state.complectVariant.isNewVariantPending,
    );
    const providerStatus = useAppSelector(state => state.documentProvider.status);
    const isDealSending = useAppSelector(state => state.dealSend.status === 'sending');
    const hasVariantSmart = useAppSelector(selectHasVariantSmart);
    // открывается другой период отдела сервиса: его сборка заменит ту, что на экране
    const isPeriodSwitching = useAppSelector(selectIsPeriodSwitching);
    const general = useAppSelector(state => state.rowSet.general);
    const alternative = useAppSelector(state => state.rowSet.alternative);
    const regionCode = useAppSelector(state => state.rowSet.context.regionCode);

    // undefined: сборка ещё поднимается, null: сборки у сделки нет
    const [baseline, setBaseline] = useState<IssueBaseline | null | undefined>(undefined);
    // строку в памяти собрал экспресс-счёт: регион выбран на его шаге «Параметры»
    const [isExpressBuild, setIsExpressBuild] = useState(false);
    // порядок наборов для сравнения при открытии: commit его не меняет, журнал знает наборы по этим номерам
    const [openedAlternativeIds, setOpenedAlternativeIds] = useState<readonly string[] | null>(null);
    const baselineRef = useRef<IssueBaseline | null | undefined>(undefined);
    const hasDeal = dealId !== null;
    const isLoading = (status: string) => status === 'idle' || status === 'loading';
    const isPreparing =
        snapshotStatus === 'loading' ||
        (hasDeal && snapshotStatus === 'idle') ||
        (hasVariantSmart && hasDeal && (isLoading(variantStatus) || (needsStages && isLoading(stagesStatus)))) ||
        providerStatus === 'loading' ||
        isPeriodSwitching ||
        isDealSending;

    useEffect(() => {
        if (isPreparing || baseline !== undefined) return;
        const state = store.getState();
        const captured = captureBuild(state, true);
        baselineRef.current = captured;
        setIsExpressBuild(state.app.expressInvoice && Boolean(findMainRow(state.rowSet.general)));
        setOpenedAlternativeIds(captured ? captured.alternative.map(set => set.id) : null);
        setBaseline(captured);
    }, [isPreparing, baseline, store]);

    const isDirty = baseline ? !isSameBuild(baseline, { regionCode, general, alternative }) : false;

    const revert = useCallback(() => {
        const base = baselineRef.current;
        if (!base) return;
        const state = store.getState();
        // порядок важен: поставщик и регион пересчитывают цены, строки базовой сборки ложатся поверх.
        // Поставщик возвращается в сделку, а выбор менеджера в его настройках остаётся
        if (base.providerId && state.documentProvider.current?.id !== base.providerId) {
            void dispatch(setDealProvider(base.providerId));
        }
        if (state.rowSet.context.regionCode !== base.regionCode) {
            dispatch(rowSetActions.setContext({ regionCode: base.regionCode }));
        }
        dispatch(rowSetActions.restore({ general: base.general, alternative: base.alternative }));
        dispatch(rowSetActions.setWithTax(base.withTax));
        dispatch(rowSetActions.selectRow(findMainRow(base.general)?.key ?? null));
    }, [dispatch, store]);

    const guardRef = useRef<Guard>(null);
    /** Откат при уходе нужен всем планам, кроме first */
    const revertOnLeaveRef = useRef(true);

    // последний откат: правки, не ставшие частью сделки, не должны остаться в памяти
    const leave = useCallback(() => {
        const base = baselineRef.current;
        if (!revertOnLeaveRef.current || !base || guardRef.current === 'done') return;
        if (!needsRevertOnLeave(base, liveBuildOf(store.getState()))) return;
        const leftId = store.getState().documentProvider.current?.id;
        revert();
        const returned = store.getState().documentProvider.current;
        toast.info(leaveRevertText(returned && returned.id !== leftId ? returned.name : null));
    }, [revert, store]);

    useEffect(
        () => () => {
            if (guardRef.current === null) leave();
        },
        [leave],
    );

    return {
        isReady: baseline !== undefined,
        hadBuild: Boolean(baseline),
        /** Базовая сборка: при открытии, после записи (commit) — записанная; null — сборки нет */
        build: baseline ?? null,
        /** Наборы для сравнения при открытии формы, по порядку; null — сборки не было */
        openedAlternativeIds,
        isExpressBuild,
        isDirty,
        revert,
        revertOnLeaveRef,
        /** Правки стали частью сделки (слепок или вариант записаны): базовая сборка — нынешняя */
        commit: () => {
            const captured = captureBuild(store.getState(), false);
            baselineRef.current = captured;
            setBaseline(captured);
        },
        /** Запрос в полёте: откат при уходе со страницы ждёт его конца */
        startFlight: () => {
            if (guardRef.current !== 'done') guardRef.current = 'flight';
        },
        /**
         * Запрос закончился. Экран уже закрыт, а счёт не выдан — последний откат
         * и тост; счёт выдан или экран открыт — ничего.
         */
        finishFlight: (isMounted: boolean) => {
            if (guardRef.current === 'flight') guardRef.current = null;
            if (!isMounted && guardRef.current === null) leave();
        },
        /** Счёт выдан: откатывать при уходе нечего */
        markDone: () => {
            guardRef.current = 'done';
        },
    };
};
