import type { OfferPdfSnapshot } from '../../offer-pdf/model/types';
import type { RowSet } from '../../row-set';

/**
 * Слепок сделки. v1 — легаси-формат (читаем через parse-v1 + map-v1),
 * v2 — новый формат на code-джойнах (пишем только его).
 */

/** Результат восстановления слепка (любой версии) в доменное состояние */
export interface RestoredState {
    /** Версия исходного слепка */
    schemaVersion: 1 | 2;
    regionCode: string | null;
    contractCode: string | null;
    supplyCode: string | null;
    general: RowSet;
    alternative: RowSet[];
    templateId: number | null;
    /** Выбранный реквизит клиента (bx_id в Bitrix); v1 его не хранил */
    rqId: number | null;
    /** Формат и стиль КП; v1 и записи до 16.11.2026 их не хранят */
    pdf: OfferPdfSnapshot | null;
    /**
     * Налог поставщика, с которым посчитаны цены строк слепка. null или
     * отсутствие поля: слепок не помнит (v1 и записи v2 до 21.12.2026).
     */
    withTax?: boolean | null;
    /** Что не удалось смапить (для лога/телеметрии) */
    warnings: string[];
}

/** Новый формат слепка (schemaVersion 2) */
export interface SnapshotV2 {
    schemaVersion: 2;
    dealId: number | null;
    domain: string;
    userId: number | null;
    serviceSmartId: number | null;
    regionCode: string | null;
    contractCode: string | null;
    supplyCode: string | null;
    general: RowSet;
    alternative: RowSet[];
    templateId: number | null;
    /** Выбранный реквизит клиента; записи до 05.11.2026 поля не имеют */
    rqId?: number | null;
    /** Формат и стиль КП (offer-pdf); записи до 16.11.2026 поля не имеют */
    pdf?: OfferPdfSnapshot | null;
    /**
     * Налог поставщика, запечённый в цены строк (×1.05, кроме LIC). Записи до
     * 21.12.2026 поля не имеют: налог такой записи принимается по поставщику
     * сделки, но только когда он определён (портал загружен, список поставщиков
     * пришёл), и строки при этом не пересчитываются.
     */
    withTax?: boolean;
    savedAt: string;
}

export const isSnapshotV2 = (value: unknown): value is SnapshotV2 =>
    typeof value === 'object' &&
    value !== null &&
    (value as { schemaVersion?: unknown }).schemaVersion === 2;
