import { createSelector } from '@reduxjs/toolkit';
import {
    contactsFillStats,
    toTraitFields,
    type ContactTraitField,
    type CrmContact,
    type ContactsFillStats,
} from '@workspace/crm-contacts';
import type { RootState } from '@/modules/app/model/store';
import { crmContactsLoadState, type CrmContactsLoadState } from '../lib/crm-contacts-load-state.util';
import type { CrmContactScope, CrmContactStatus } from './types';

export const selectCrmContacts = (state: RootState): CrmContact[] => state.crmContact.items;

export const selectCrmContactStatus = (state: RootState): CrmContactStatus => state.crmContact.status;

/**
 * Загрузка контактов для экрана: общий источник карточки контактов и чек-листа
 * отчёта. Слепок портала приходит отдельно, пока его нет, контакты не грузятся.
 */
export const selectCrmContactsLoadState = (state: RootState): CrmContactsLoadState =>
    crmContactsLoadState(Boolean(state.portal.current), state.crmContact.status);

/** Сделка и компания, чьи контакты собираются: из placement и из карточки сделки. */
export const selectCrmContactScope = createSelector(
    [
        (state: RootState) => state.app.dealId,
        (state: RootState) => state.app.bitrix.company?.ID,
    ],
    (dealId, companyId): CrmContactScope => ({
        dealId: dealId && dealId > 0 ? dealId : null,
        companyId: Number(companyId) > 0 ? Number(companyId) : null,
    }),
);

/** Признаки контакта по слепку портала; слепка нет, признаков нет. */
export const selectCrmTraitFields = createSelector(
    [(state: RootState) => state.portal.current?.contact?.bitrixfields],
    (fields): ContactTraitField[] => toTraitFields(fields),
);

/** Заполненность контактов: сколько, откуда, у скольких нет телефона и должности. */
export const selectCrmContactsFill = createSelector(
    [selectCrmContacts],
    (contacts): ContactsFillStats => contactsFillStats(contacts),
);

export const selectCrmContactById = (state: RootState, contactId: number | null): CrmContact | null =>
    contactId === null ? null : (state.crmContact.items.find(item => item.id === contactId) ?? null);
