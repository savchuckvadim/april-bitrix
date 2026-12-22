'use client';

import { useCallback, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectRequisitesLookupEnabled } from '@/modules/entities/app-settings';
import { rqFromInnOfferNote } from '../lib/rq-from-inn-offer.util';
import { buildRqFromInnView, openRqFromInnSession } from '../lib/rq-from-inn-view.util';
import { createRqFromInn, lookupRqFromInn } from '../model/RqFromInnThunk';
import {
    selectRqFromInnCurrentType,
    selectRqFromInnOffer,
    selectRqFromInnTypeOptions,
} from '../model/selectors';
import type { RqFromInnDialogModel, RqFromInnLookup, RqFromInnSession } from '../model/types';

const LOOKUP_CRASH_TEXT = 'Поиск по ИНН не сработал.';
const SUBMIT_CRASH_TEXT = 'Не удалось создать реквизит. Попробуйте ещё раз.';

/**
 * «Создать реквизиты по ИНН»: у компании нет реквизитов, а ИНН записан.
 * Нажатие ищет ИНН в реестре (кнопка крутится), затем открывает окно с
 * найденным и выбором типа клиента. Поиск недоступен или не дал данных:
 * то же окно без данных, «Продолжить» ведёт в обычный новый реквизит с ИНН.
 * Окно закрывается, когда реквизит создан или открыт его черновик; ошибка до
 * создания остаётся в окне. Флаги «ищем» и «создаём» снимаются при любом
 * исходе, даже при неожиданном сбое: кнопка не крутится вечно, окно закрывается.
 */
export const useRqFromInn = () => {
    const dispatch = useAppDispatch();
    const offer = useAppSelector(selectRqFromInnOffer);
    const options = useAppSelector(selectRqFromInnTypeOptions);
    const current = useAppSelector(selectRqFromInnCurrentType);
    const lookupEnabled = useAppSelector(selectRequisitesLookupEnabled);
    const [searching, setSearching] = useState(false);
    const [session, setSession] = useState<RqFromInnSession | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const context = offer ? { inn: offer.inn, options, current } : null;
    const view = session && context ? buildRqFromInnView(session, context) : null;

    const start = useCallback(async () => {
        if (!offer || searching || session) return;
        setSearching(true);
        let lookup: RqFromInnLookup;
        try {
            lookup = await dispatch(lookupRqFromInn(offer.inn));
        } catch (crash) {
            console.error('rq-from-inn: поиск по ИНН упал', crash);
            lookup = { parties: [], reason: LOOKUP_CRASH_TEXT };
        } finally {
            setSearching(false);
        }
        setError(null);
        setSession(openRqFromInnSession(lookup, { inn: offer.inn, options, current }));
    }, [dispatch, offer, options, current, searching, session]);

    const startNow = useCallback(() => void start(), [start]);

    const update = (patch: Partial<RqFromInnSession>) =>
        setSession(previous => (previous ? { ...previous, ...patch } : previous));

    const submit = async () => {
        if (!session?.typeCode || !context || !view?.canSubmit || saving) return;
        setSaving(true);
        setError(null);
        try {
            const result = await dispatch(
                createRqFromInn({
                    inn: context.inn,
                    party: session.parties[session.partyIndex] ?? null,
                    typeCode: session.typeCode,
                }),
            );
            if (result.kind === 'failed') setError(result.error);
            else setSession(null);
        } catch (crash) {
            console.error('rq-from-inn: реквизит по ИНН не создан', crash);
            setError(SUBMIT_CRASH_TEXT);
        } finally {
            setSaving(false);
        }
    };

    const close = () => {
        if (saving) return;
        setSession(null);
        setError(null);
    };

    const dialog: RqFromInnDialogModel | null =
        view && context
            ? {
                  ...view,
                  inn: context.inn,
                  saving,
                  error,
                  selectType: code => update({ typeCode: code }),
                  selectParty: value => update({ partyIndex: Number(value) }),
                  submit: () => void submit(),
                  close,
              }
            : null;

    return {
        /** ИНН компании для блока; блок не нужен — null. */
        offer,
        /** Подпись блока: про реестр, только когда поиск включён. */
        offerNote: rqFromInnOfferNote(lookupEnabled),
        searching,
        start: startNow,
        dialog,
    };
};
