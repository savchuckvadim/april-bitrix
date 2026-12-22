import { partyOptionLabel } from '@/modules/entities/bx-rq/lib/rq-lookup.util';
import type { RqFromInnLookup, RqFromInnSession } from '../model/types';
import { partySummary, type PartySummary } from './party-summary.util';
import {
    innTypeHint,
    isPersonRqType,
    isRqTypeFitInn,
    pickInitialTypeCode,
    typeMismatchNote,
    type RqFromInnCurrentType,
    type RqFromInnTypeOption,
} from './rq-from-inn-type.util';

export const MANUAL_NOTE = 'Данные по ИНН не получены — заполните реквизит вручную.';
export const PERSON_NOTE =
    'О физлице в реестре данных нет: реквизит создастся с ИНН, остальное заполните в окне правки.';

export interface RqFromInnTypeItem {
    code: string;
    label: string;
    /** Тип не подходит к ИНН по числу цифр. */
    disabled: boolean;
}

export interface RqFromInnPartyItem {
    value: string;
    title: string;
    meta: string;
}

/** Всё, что показывает окно «Реквизиты по ИНН». */
export interface RqFromInnView {
    /** Найденная запись; данных нет — null, «Продолжить» открывает новый реквизит с ИНН. */
    party: PartySummary | null;
    /** Записей несколько (головная и филиалы): выбор; одна — пусто. */
    partyChoices: RqFromInnPartyItem[];
    partyValue: string;
    /** Пометка ручного заполнения и её причина. */
    manualNote: string | null;
    reason: string | null;
    types: RqFromInnTypeItem[];
    /** Выбранный тип; не выбран — пустая строка. */
    typeValue: string;
    /** Почему часть типов недоступна. */
    innHint: string | null;
    /** Тип клиента расходится с реестром. */
    mismatchNote: string | null;
    /** Выбран тип физлица: реквизит создастся только с ИНН. */
    personNote: string | null;
    submitLabel: string;
    canSubmit: boolean;
}

export interface RqFromInnContext {
    inn: string;
    options: readonly RqFromInnTypeOption[];
    current: RqFromInnCurrentType | null;
}

/** Окно открывается: первая запись (действующие первыми) и тип по правилу предвыбора. */
export const openRqFromInnSession = (lookup: RqFromInnLookup, context: RqFromInnContext): RqFromInnSession => ({
    ...lookup,
    partyIndex: 0,
    typeCode: pickInitialTypeCode({ ...context, party: lookup.parties[0] ?? null }),
});

/** Окно по выбору менеджера: сводка, варианты типа, пометки, доступность кнопки. */
export const buildRqFromInnView = (session: RqFromInnSession, context: RqFromInnContext): RqFromInnView => {
    const { inn, options, current } = context;
    const party = session.parties[session.partyIndex] ?? null;
    const types = options.map(option => ({
        code: option.code,
        label: option.label,
        disabled: !isRqTypeFitInn(option.rqType, inn),
    }));
    const selected = options.find(option => option.code === session.typeCode) ?? null;
    const selectedFits = selected !== null && isRqTypeFitInn(selected.rqType, inn);

    return {
        party: party ? partySummary(party) : null,
        partyChoices:
            session.parties.length > 1
                ? session.parties.map((item, index) => ({ value: String(index), ...partyOptionLabel(item) }))
                : [],
        partyValue: String(session.partyIndex),
        manualNote: party ? null : MANUAL_NOTE,
        reason: party ? null : session.reason,
        types,
        typeValue: selected?.code ?? '',
        innHint: types.some(type => type.disabled) ? innTypeHint(inn) : null,
        mismatchNote: typeMismatchNote({ options, party, current }),
        personNote: party && selected && isPersonRqType(selected.rqType) ? PERSON_NOTE : null,
        submitLabel: party ? 'Создать' : 'Продолжить',
        canSubmit: selectedFits,
    };
};
