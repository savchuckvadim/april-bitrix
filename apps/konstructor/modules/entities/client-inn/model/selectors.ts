import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
// прямой путь, мимо барреля с UI: селектор читают шапка и слушатели оболочки
import { collectOtherRqInns, getRqInn } from '@/modules/entities/bx-rq/lib/rq-inn.util';
import { buildInnSyncPlan } from '../lib/build-inn-sync-plan.util';
import { readCompanyInn } from '../lib/company-inn.util';
import { resolveCurrentInn } from '../lib/resolve-current-inn.util';
import type { InnSyncPlan } from './types';

type Entity = Record<string, unknown> | null;

/**
 * ИНН текущего сохранённого реквизита: от него зависят шапка, счёт и запись в
 * сделку с компанией. Единственный селектор «чей ИНН сейчас текущий».
 */
export const selectCurrentRequisiteInn = (state: RootState): string | null =>
    getRqInn(state.bxrq.current.item);

/**
 * `op_inn` компании как есть, без сверки с реквизитами. Только чтение: пишет
 * это поле один бэк (`syncCurrentInn` и event-sales).
 */
export const selectCompanyInn = createSelector(
    [
        (state: RootState) => state.app.bitrix.company,
        (state: RootState) => state.portal.current?.company?.bitrixfields ?? null,
    ],
    (company, companyFields): string | null =>
        readCompanyInn(company as unknown as Entity, companyFields),
);

/** ИНН остальных сохранённых реквизитов компании (любого типа клиента). */
export const selectOtherRequisiteInns = createSelector(
    [(state: RootState) => state.bxrq.rqs, (state: RootState) => state.bxrq.current.item],
    collectOtherRqInns,
);

/**
 * Текущий ИНН клиента: ИНН текущего реквизита, без него `op_inn` компании,
 * если он не остался от другого реквизита. За ним идут шапка и поле «Кому».
 * undefined — компании нет, ИНН записать некуда; null — не заполнен.
 */
export const selectCurrentInn = createSelector(
    [
        selectCurrentRequisiteInn,
        selectOtherRequisiteInns,
        selectCompanyInn,
        (state: RootState) => Boolean(state.app.bitrix.company),
    ],
    (requisiteInn, otherRequisiteInns, companyInn, hasCompany): string | null | undefined =>
        resolveCurrentInn({
            requisiteInn,
            otherRequisiteInns,
            companyInn,
            canRecord: hasCompany,
        }).value,
);

/** Что записать, чтобы ИНН сделки и компании стал ИНН текущего реквизита; null — делать нечего. */
export const selectInnSyncPlan = (state: RootState): InnSyncPlan | null =>
    buildInnSyncPlan({
        requisiteInn: selectCurrentRequisiteInn(state),
        domain: state.app.domain || null,
        userId: Number(state.app.bitrix.user?.ID) || null,
        deal: state.app.bitrix.deal as unknown as Entity,
        dealFields: state.portal.current?.bitrixDeal?.bitrixfields,
        company: state.app.bitrix.company as unknown as Entity,
        companyFields: state.portal.current?.company?.bitrixfields,
    });
