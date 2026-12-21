'use client';

import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { digitsOf } from '@/modules/shared/lib/inn-validate.util';
import { bxrqActions } from '../../model/BxRqSlice';
import { BX_ADDRESS_TYPE, type RQ_TYPE, type RqItem } from '../../model/types';
import type { RqLookupParty } from '../../model/dto';
import {
    canLookupByInn,
    codesToBlur,
    confirmedChanges,
    filledCount,
    lookupOutcome,
    planPartyFill,
    sortParties,
    type RqFieldValues,
    type RqLookupChange,
    type RqPartyPlan,
    type RqPendingAddress,
} from '../rq-lookup.util';
import { useRqLookup } from './use-rq-lookup';
import { useRqLookupEnabled } from './use-lookup';

interface InnLookupParams {
    /** ИНН, как он сейчас в окне. */
    inn: string;
    recordType: RQ_TYPE | undefined;
    fields: readonly RqItem[];
    /** Значения полей окна: ввод менеджера уже учтён. */
    values: RqFieldValues;
    /** Записать значение в поле окна, как при ручном вводе. */
    onChange: (code: string, value: string) => void;
    /** Пересчитать падежи и ФИО, как при уходе из поля. */
    onBlur: (code: string, value: string) => void;
}

/** Что показано под кнопкой после поиска. */
export type InnLookupView =
    | { kind: 'idle' }
    | { kind: 'empty' }
    | { kind: 'choose'; items: RqLookupParty[] }
    | { kind: 'replace'; party: RqLookupParty; plan: RqPartyPlan; digits: string }
    | { kind: 'done'; count: number; warnings: string[]; addressLine: string | null };

const IDLE: InnLookupView = { kind: 'idle' };

const ADDRESS_CHANGE_CODE = 'lookup-address';

/** Список «было → станет» для окна согласия: поля и юридический адрес одной строкой. */
const replaceChangesOf = (view: InnLookupView): RqLookupChange[] => {
    if (view.kind !== 'replace') return [];
    const { address } = view.plan;
    return [
        ...view.plan.replace,
        ...(address.kind === 'replace'
            ? [{ code: ADDRESS_CHANGE_CODE, label: 'Юридический адрес', current: address.currentLine, next: address.nextLine }]
            : []),
    ];
};

/**
 * «Заполнить по ИНН» в окне основных данных. Ответ приходит через секунды,
 * поэтому план строится по свежим значениям окна (`latest`), а не по тем, что
 * были при нажатии: введённое за это время не затирается. Пустые поля
 * заполняются сразу, введённое заменяется только после согласия менеджера.
 * Юридический адрес откладывается в сторе с ИНН и пишется после сохранения
 * реквизита (`saveBaseWithLookupAddress`).
 */
export const useInnLookup = (params: InnLookupParams) => {
    const { inn, recordType, onChange, onBlur } = params;
    const dispatch = useAppDispatch();
    const enabled = useRqLookupEnabled();
    const lookup = useRqLookup();
    const [view, setView] = useState<InnLookupView>(IDLE);
    const addressFields = useAppSelector(
        state =>
            state.bxrq.creating.base?.address.items.find(item => item.type_id === BX_ADDRESS_TYPE.REGISTERED)
                ?.fields ?? null,
    );
    const pending = useAppSelector(state => state.bxrq.creating.lookupAddress);
    const draftId = useAppSelector(state => state.bxrq.creating.base?.bx_id ?? null);

    const latest = useRef({ ...params, addressFields, pending, draftId });
    useEffect(() => {
        latest.current = { ...params, addressFields, pending, draftId };
    });

    const digits = digitsOf(inn);
    const { reset } = lookup;
    // другой ИНН: прежний результат к нему уже не относится
    useEffect(() => {
        reset();
        setView(IDLE);
    }, [digits, reset]);

    const busy = lookup.status === 'loading';
    const canRun = canLookupByInn(inn, recordType, enabled, busy);

    const write = (changes: RqFieldValues) => {
        for (const [code, value] of Object.entries(changes)) onChange(code, value);
        for (const code of codesToBlur(Object.keys(changes))) onBlur(code, changes[code] ?? '');
    };

    /** Отложенный адрес этого ИНН: под другим ИНН он не считается. */
    const pendingFor = (searched: string, saved: RqPendingAddress | null): RqFieldValues | null =>
        saved && digitsOf(saved.inn) === searched ? saved.values : null;

    const planFor = (party: RqLookupParty, searched: string): RqPartyPlan => {
        const now = latest.current;
        return planPartyFill(party, now.recordType, now.fields, now.values, now.addressFields, pendingFor(searched, now.pending));
    };

    const apply = (party: RqLookupParty, searched: string) => {
        const plan = planFor(party, searched);
        write(plan.fill);
        const { address } = plan;
        if (address.kind === 'none') dispatch(bxrqActions.setLookupAddress({ value: null }));
        if (address.kind === 'fill') dispatch(bxrqActions.setLookupAddress({ value: { inn: searched, values: address.values } }));
        const needsConsent = plan.replace.length > 0 || address.kind === 'replace';
        if (needsConsent) {
            setView({ kind: 'replace', party, plan, digits: searched });
            return;
        }
        const willWrite =
            address.kind === 'fill' || (address.kind === 'same' && pendingFor(searched, latest.current.pending) !== null);
        setView({
            kind: 'done',
            count: filledCount(plan),
            warnings: plan.warnings,
            addressLine: willWrite && address.kind !== 'none' ? address.nextLine : null,
        });
    };

    const run = async () => {
        if (!canRun) return;
        const searched = digits;
        const startedDraft = latest.current.draftId;
        const items = await lookup.find(searched);
        if (!items) return;
        // окно перешло на другой черновик, пока шёл запрос
        if (latest.current.draftId !== startedDraft) return;
        const outcome = lookupOutcome(items);
        if (outcome === 'empty') setView({ kind: 'empty' });
        else if (outcome === 'single') apply(items[0]!, searched);
        else setView({ kind: 'choose', items: sortParties(items) });
    };

    const choose = (party: RqLookupParty) => apply(party, digits);

    const confirmReplace = () => {
        if (view.kind !== 'replace') return;
        const now = latest.current;
        const fresh = planFor(view.party, view.digits);
        write(
            Object.fromEntries(confirmedChanges(view.plan.replace, now.values).map(change => [change.code, change.next])),
        );
        const stillSame = fresh.address.kind === 'replace' && fresh.address.currentLine === view.plan.address.currentLine;
        if (view.plan.address.kind === 'replace' && stillSame) {
            dispatch(bxrqActions.setLookupAddress({ value: { inn: view.digits, values: fresh.address.values } }));
        }
        setView({
            kind: 'done',
            count: filledCount(view.plan) + confirmedChanges(view.plan.replace, now.values).length + (stillSame ? 1 : 0),
            warnings: view.plan.warnings,
            addressLine: stillSame ? fresh.address.nextLine : null,
        });
    };

    const keepMine = () => {
        if (view.kind !== 'replace') return;
        setView({ kind: 'done', count: filledCount(view.plan), warnings: view.plan.warnings, addressLine: null });
    };

    return {
        enabled,
        canRun,
        busy,
        failure: lookup.status === 'error' ? lookup.failure : null,
        view,
        replaceChanges: replaceChangesOf(view),
        run,
        choose,
        confirmReplace,
        keepMine,
    };
};
