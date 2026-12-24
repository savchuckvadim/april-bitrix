import type { RootState } from '@/modules/app/model/store';
import {
    buildOfRecord,
    COMPLECT_MODE,
    isSameBuild,
    selectComplectMode,
    selectIsVariantAwaited,
} from '@/modules/entities/complect-variant';
import { selectDealProductRows } from '@/modules/entities/offer-document';
import { findMainRow, type BitrixProductRow } from '@/modules/entities/row-set';
import type { ServicePeriodMode } from '@/modules/entities/service-offer';
import { buildCurrentSnapshotV2, type SnapshotV2 } from '@/modules/entities/snapshot';

/**
 * Что подтверждённая отправка этой сессии записала в сделку: слепок целиком
 * (сборка, поставщик, реквизиты, шаблон и стиль КП, черновики) и строки всех
 * участников, когда варианты продаются вместе. Слепок из базы сюда не попадает:
 * его пишут и без полей сделки (открытие варианта, выпуск документов), поэтому о
 * содержимом сделки он не говорит.
 */
export interface SavedBuild {
    snapshot: SnapshotV2;
    period: ServicePeriodMode;
    /** Строки всех участников, когда варианты продаются вместе; иначе null */
    jointRows: BitrixProductRow[] | null;
}

/** Состояние, которое уходит в сделку этой отправкой; у созданной сделки номер приходит с ответом. */
export const takeSavedBuild = (state: RootState, dealId: number | null = state.app.dealId): SavedBuild | null => {
    if (!findMainRow(state.rowSet.general)) return null;
    const snapshot = buildCurrentSnapshotV2(
        { ...state, app: { ...state.app, dealId } },
        { withDocuments: true },
    );
    return (
        snapshot && {
            snapshot,
            period: state.serviceOffer.mode,
            jointRows:
                selectComplectMode(state) === COMPLECT_MODE.compare ? null : selectDealProductRows(state).rows,
        }
    );
};

/**
 * Сравниваются данные: время записи, автор и номер элемента сервисного смарта
 * их не меняют. Поставщик номера счёта пишется в слепок сам, как только номер
 * получен (invoice-owner.listener): ради него сделка не пересохраняется.
 */
const fingerprint = ({ snapshot, period, jointRows }: SavedBuild): string =>
    JSON.stringify({
        snapshot: { ...snapshot, savedAt: null, userId: null, serviceSmartId: null, invoiceNumberOwner: null },
        period,
        jointRows,
    });

/** Запись открытого варианта отстала от сборки: прошлое сохранение дошло до сделки, но не до варианта. */
const isOpenVariantBehind = (state: RootState): boolean => {
    const { records, openVariantSmartId } = state.complectVariant;
    const record =
        openVariantSmartId === null
            ? undefined
            : records.find(candidate => candidate.variantSmartId === openVariantSmartId);
    const recorded = record ? buildOfRecord(record) : null;
    if (!recorded) return false;
    const { general, alternative, context } = state.rowSet;
    return !isSameBuild(recorded, { regionCode: context.regionCode, general, alternative });
};

/**
 * Сделку нужно сохранить: что в ней лежит, в этой сессии ещё не подтверждено,
 * сборка с тех пор менялась, вариант ещё не заведён или его запись отстала.
 */
export const isDealSaveNeeded = (state: RootState): boolean => {
    const { saved } = state.dealSend;
    if (!saved || selectIsVariantAwaited(state) || isOpenVariantBehind(state)) return true;
    const live = takeSavedBuild(state);
    return !live || fingerprint(saved) !== fingerprint(live);
};
