'use client';

import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { buildRqFromInnView, openRqFromInnSession } from '../lib/rq-from-inn-view.util';
import { createRqFromInn, lookupRqFromInn } from '../model/RqFromInnThunk';
import {
    selectRqFromInnCurrentType,
    selectRqFromInnOffer,
    selectRqFromInnTypeOptions,
} from '../model/selectors';
import type { RqFromInnDialogModel, RqFromInnSession } from '../model/types';

/**
 * «Создать реквизиты по ИНН»: у компании нет реквизитов, а ИНН записан.
 * Нажатие ищет ИНН в реестре (кнопка крутится), затем открывает окно с
 * найденным и выбором типа клиента. Поиск недоступен или не дал данных:
 * то же окно без данных, «Продолжить» ведёт в обычный новый реквизит с ИНН.
 * Окно закрывается, когда реквизит создан или открыт его черновик; ошибка до
 * создания остаётся в окне.
 */
export const useRqFromInn = () => {
    const dispatch = useAppDispatch();
    const offer = useAppSelector(selectRqFromInnOffer);
    const options = useAppSelector(selectRqFromInnTypeOptions);
    const current = useAppSelector(selectRqFromInnCurrentType);
    const [searching, setSearching] = useState(false);
    const [session, setSession] = useState<RqFromInnSession | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const context = offer ? { inn: offer.inn, options, current } : null;
    const view = session && context ? buildRqFromInnView(session, context) : null;

    const start = async () => {
        if (!context || searching || session) return;
        setSearching(true);
        const lookup = await dispatch(lookupRqFromInn(context.inn));
        setSearching(false);
        setError(null);
        setSession(openRqFromInnSession(lookup, context));
    };

    const update = (patch: Partial<RqFromInnSession>) =>
        setSession(previous => (previous ? { ...previous, ...patch } : previous));

    const submit = async () => {
        if (!session?.typeCode || !context || !view?.canSubmit || saving) return;
        setSaving(true);
        setError(null);
        const result = await dispatch(
            createRqFromInn({
                inn: context.inn,
                party: session.parties[session.partyIndex] ?? null,
                typeCode: session.typeCode,
            }),
        );
        setSaving(false);
        if (result.kind === 'failed') setError(result.error);
        else setSession(null);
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
        searching,
        start: () => void start(),
        dialog,
    };
};
