import { lruMemoize } from '@reduxjs/toolkit';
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

/**
 * Срезы стора, которые читает isDealSaveNeeded: слепок сделки
 * (buildCurrentSnapshotV2), варианты с их записями и строки участников
 * (selectDealProductRows). Правило начало читать ещё один срез: добавить его
 * сюда, иначе галочка на кнопке переживёт правку в нём. Полноту списка
 * сторожит тест «правило читает только срезы из списка».
 */
export const SAVE_RULE_SLICES = [
    'app',
    'portal',
    'catalog',
    'rowSet',
    'complectVariant',
    'snapshot',
    'offerPdf',
    'documentProvider',
    'supplyReport',
    'serviceOffer',
] as const satisfies readonly (keyof RootState)[];

/** Для правила два состояния равны: та же запись о сохранённом и те же срезы по ссылке. */
const isSameSaveRuleInput = (left: RootState, right: RootState): boolean =>
    left.dealSend.saved === right.dealSend.saved && SAVE_RULE_SLICES.every(slice => left[slice] === right[slice]);

/**
 * isDealSaveNeeded с памятью на последний вызов: правило сериализует слепок
 * целиком (JSON.stringify) и разбирает запись варианта, поэтому считается
 * заново, только когда сменился хотя бы один срез из SAVE_RULE_SLICES.
 */
const isSavedBuildCurrent = lruMemoize((state: RootState): boolean => !isDealSaveNeeded(state), {
    equalityCheck: isSameSaveRuleInput,
});

/**
 * Сделка сохранена и с тех пор не отстала от сборки: по этому признаку горит
 * галочка на «Сохранить сделку». Правило то же, что решает, сохранять ли по
 * «Далее» (isDealSaveNeeded). Пока отправки не было, она идёт, упала или что
 * лежит в сделке, неизвестно, ответ готов без сравнения слепков.
 */
export const selectIsDealUpToDate = (state: RootState): boolean =>
    state.dealSend.status === 'done' && state.dealSend.saved !== null && isSavedBuildCurrent(state);
