'use client';

import { useEffect, useRef, useState } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { RqItem } from '../../model/types';
import {
    canLookupByBic,
    confirmedChanges,
    planBankFill,
    type RqBankPlan,
    type RqFieldValues,
} from '../rq-lookup.util';
import { useBankLookup } from './use-bank-lookup';
import { useRqLookupEnabled } from './use-lookup';

interface BicLookupParams {
    /** БИК, как он сейчас в окне. */
    bic: string;
    fields: readonly RqItem[];
    /** Значения полей окна: ввод менеджера уже учтён. */
    values: RqFieldValues;
    /** Записать значение в поле окна, как при ручном вводе. */
    onChange: (code: string, value: string) => void;
}

/** Что показано под кнопкой после поиска банка. */
export type BicLookupView =
    | { kind: 'idle' }
    | { kind: 'replace'; plan: RqBankPlan }
    | { kind: 'done'; count: number; warnings: string[] };

const IDLE: BicLookupView = { kind: 'idle' };

/** «Найти по БИК» в окне банковских реквизитов: те же правила, что у поиска по ИНН. */
export const useBicLookup = (params: BicLookupParams) => {
    const { bic, onChange } = params;
    const enabled = useRqLookupEnabled();
    const lookup = useBankLookup();
    const [view, setView] = useState<BicLookupView>(IDLE);
    const draftId = useAppSelector(state => state.bxrq.creating.bank?.id ?? null);

    const latest = useRef({ ...params, draftId });
    useEffect(() => {
        latest.current = { ...params, draftId };
    });

    const { reset } = lookup;
    const bicValue = bic.trim();
    useEffect(() => {
        reset();
        setView(IDLE);
    }, [bicValue, reset]);

    const busy = lookup.status === 'loading';
    const canRun = canLookupByBic(bic, enabled, busy);

    const write = (changes: RqFieldValues) => {
        for (const [code, value] of Object.entries(changes)) onChange(code, value);
    };

    const run = async () => {
        if (!canRun) return;
        const startedDraft = latest.current.draftId;
        const bank = await lookup.find(bicValue);
        // не найден или ошибка: причину показывает failure/notFound
        if (!bank || latest.current.draftId !== startedDraft) return;
        const now = latest.current;
        const plan = planBankFill(bank, now.fields, now.values);
        write(plan.fill);
        setView(
            plan.replace.length > 0
                ? { kind: 'replace', plan }
                : { kind: 'done', count: Object.keys(plan.fill).length, warnings: plan.warnings },
        );
    };

    const confirmReplace = () => {
        if (view.kind !== 'replace') return;
        const still = confirmedChanges(view.plan.replace, latest.current.values);
        write(Object.fromEntries(still.map(change => [change.code, change.next])));
        setView({ kind: 'done', count: Object.keys(view.plan.fill).length + still.length, warnings: view.plan.warnings });
    };

    const keepMine = () => {
        if (view.kind === 'replace') setView({ kind: 'done', count: Object.keys(view.plan.fill).length, warnings: view.plan.warnings });
    };

    return {
        enabled,
        canRun,
        busy,
        failure: lookup.status === 'error' ? lookup.failure : null,
        notFound: lookup.status === 'done' && lookup.bank === null,
        view,
        run,
        confirmReplace,
        keepMine,
    };
};
