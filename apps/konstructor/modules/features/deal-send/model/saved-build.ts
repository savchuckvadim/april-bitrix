import type { RootState } from '@/modules/app/model/store';
import {
    COMPLECT_MODE,
    isSameBuild,
    selectComplectMode,
    type BuildLike,
} from '@/modules/entities/complect-variant';
import { selectDealProductRows } from '@/modules/entities/offer-document';
import { getComplectVariantPbxSmartEntityId } from '@/modules/entities/portal';
import { findMainRow, type BitrixProductRow } from '@/modules/entities/row-set';
import type { ServicePeriodMode } from '@/modules/entities/service-offer';
import type { InvoiceNumberOwner, SnapshotDocumentDrafts } from '@/modules/entities/snapshot';

/**
 * Что лежит в сделке: сборка и то, что сохранение пишет вместе с ней. Ссылки на
 * куски стора, сравнение идёт только при переходе к документам.
 */
export interface SavedBuild extends BuildLike {
    period: ServicePeriodMode;
    /** Строки всех участников, когда варианты продаются вместе; иначе null */
    jointRows: BitrixProductRow[] | null;
    /** null — слепок поставщика не помнит, по нему не сравниваем */
    providerId: string | null;
    rqId: number | null;
    invoiceNumberOwner: InvoiceNumberOwner | null;
    supplyDraft: SnapshotDocumentDrafts['supplyReport'] | null;
}

const isSameValue = (left: unknown, right: unknown): boolean =>
    left === right || JSON.stringify(left) === JSON.stringify(right);

const currentBuild = (state: RootState): SavedBuild => ({
    regionCode: state.rowSet.context.regionCode,
    general: state.rowSet.general,
    alternative: state.rowSet.alternative,
    period: state.serviceOffer.mode,
    jointRows:
        selectComplectMode(state) === COMPLECT_MODE.compare ? null : selectDealProductRows(state).rows,
    providerId: state.documentProvider.current?.id ?? null,
    rqId: state.snapshot.rqId,
    invoiceNumberOwner: state.snapshot.invoiceNumberOwner,
    supplyDraft: state.supplyReport.draft,
});

/** Состояние, которое уходит в сделку этой отправкой. */
export const takeSavedBuild = (state: RootState): SavedBuild | null =>
    findMainRow(state.rowSet.general) ? currentBuild(state) : null;

/**
 * Слепок сделки только что разложен: он и лежит в сделке. Поставщик берётся из
 * слепка: список поставщиков может быть ещё в пути.
 */
export const takeRestoredBuild = (state: RootState): SavedBuild | null => {
    const build = takeSavedBuild(state);
    return build && { ...build, providerId: state.snapshot.provider?.id ?? null };
};

/** Сборка ждёт свой вариант: его заводит сохранение, поэтому сохранить нужно. */
const isVariantPending = (state: RootState): boolean => {
    const { status, openVariantSmartId, records, isNewVariantPending } = state.complectVariant;
    return (
        Boolean(getComplectVariantPbxSmartEntityId(state.portal.current)) &&
        status === 'ready' &&
        openVariantSmartId === null &&
        (records.length === 0 || isNewVariantPending)
    );
};

/** В сделке не то, что на экране: сборка менялась, прошлое сохранение упало или вариант ещё не заведён. */
export const isDealSaveNeeded = (state: RootState): boolean => {
    const { saved, failure, status } = state.dealSend;
    if (!saved || failure || status === 'error' || isVariantPending(state)) return true;
    const live = currentBuild(state);
    return (
        !isSameBuild(saved, live) ||
        saved.period !== live.period ||
        (saved.providerId !== null && saved.providerId !== live.providerId) ||
        !isSameValue(saved.jointRows, live.jointRows) ||
        saved.rqId !== live.rqId ||
        !isSameValue(saved.invoiceNumberOwner, live.invoiceNumberOwner) ||
        !isSameValue(saved.supplyDraft, live.supplyDraft)
    );
};
