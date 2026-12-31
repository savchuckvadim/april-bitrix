import type { IBXProductRowRow } from '@bitrix/domain/crm/product-row/interface/bx-product-row.interface';
import type { ComplectVariantStage } from '../../complect-variant/lib/stage';
import type { ComplectComposition } from '../../complect-variant/model/dto';
import type { OfferPdfSnapshot } from '../../offer-pdf/model/types';
import type { RowSet } from '../../row-set';
import type { SupplyReportDraft } from '../../supply-report-document/model/types';

/**
 * Слепок сделки. v1 — легаси-формат (читаем через parse-v1 + map-v1),
 * v2 — новый формат на code-джойнах (пишем только его).
 */

/**
 * Поставщик документов, которого помнит слепок: id (agents.id) и название на
 * случай, если id в списке портала уже другой. Пустое поле — слепок его не знает.
 */
export interface SnapshotProvider {
    id: string | null;
    name: string | null;
}

/**
 * Номер счёта сделки и поставщик, у нумератора которого он взят: у каждого
 * поставщика свой нумератор (префиксы, сверка оплат 1С), номер одного другому
 * не годится.
 */
export interface InvoiceNumberOwner {
    number: string;
    providerId: string;
}

/**
 * Набор варианта комплекта на следующий период отдела сервиса. Время записи,
 * номер счёта и черновики документов есть только у слепка самого периода.
 */
export interface PeriodVariantBuild {
    /** Элемент смарта «Варианты комплекта» */
    variantSmartId: number;
    snapshot: Omit<SnapshotV2, 'savedAt' | 'documents' | 'invoiceNumberOwner'>;
    /** Товарные строки набора: перезаключение пишет их в копию варианта */
    productRows: IBXProductRowRow[];
}

/** Стадия варианта на следующий период, по ней видно, закрыт ли он в нём: у элемента смарта стадия действующего комплекта. */
export interface PeriodVariantStage {
    variantSmartId: number;
    stage: ComplectVariantStage;
}

/** Варианты комплекта в следующем периоде: настройки сборки с открытым вариантом, наборы и стадии. */
export interface PeriodVariants {
    composition: ComplectComposition;
    builds: PeriodVariantBuild[];
    stages: PeriodVariantStage[];
    /**
     * В `builds` все варианты периода: кого в списке нет, того завели в текущем
     * периоде позже. Нет поля — список вариантов при записи не был загружен.
     */
    isComplete?: boolean;
}

/**
 * Черновики документов сделки: значения, которым нет места в полях сделки.
 * Пишутся только в слепок самой сделки (варианты комплекта и избранное их не
 * несут), вместе со сборкой.
 */
export interface SnapshotDocumentDrafts {
    /** Блок «Поставка» отчёта о поставке: код поля → значение */
    supplyReport?: SupplyReportDraft;
    /** Поля договора и поставки, которых на портале нет (у смарта полей меньше, чем у сделки): код → значение */
    contractFields?: Record<string, string>;
    /** Только слепок следующего периода отдела сервиса: в самих вариантах лежит действующий комплект */
    periodVariants?: PeriodVariants;
}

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
    /**
     * Поставщик, с которым записан слепок. null или отсутствие поля: слепок
     * не помнит (v1 и записи v2 до 23.12.2026).
     */
    provider?: SnapshotProvider | null;
    /** Чей номер счёта в сделке на момент записи; null или нет поля — слепок не помнит */
    invoiceNumberOwner?: InvoiceNumberOwner | null;
    /** Черновики документов сделки; v1 и записи до 23.12.2026 их не хранят */
    documents?: SnapshotDocumentDrafts | null;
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
    /**
     * Поставщик документов (agents.id и название). Записи до 23.12.2026 полей не
     * имеют. Слепок сделки подсказывает поставщика при входе, если поле сделки
     * его не назвало; вариант и заготовка поставщика сделки не меняют.
     */
    providerId?: string;
    providerName?: string;
    /**
     * Номер счёта сделки и его поставщик на момент записи (записи до 23.12.2026
     * поля не имеют). Номер в сделке другой — его взяли после записи, при
     * поставщике этого слепка (providerId).
     */
    invoiceNumberOwner?: InvoiceNumberOwner;
    /**
     * Черновики документов сделки (блок «Поставка» отчёта о поставке). Есть
     * только в слепке сделки и только когда черновик не пуст; записи до
     * 23.12.2026 поля не имеют.
     */
    documents?: SnapshotDocumentDrafts;
    savedAt: string;
}

export const isSnapshotV2 = (value: unknown): value is SnapshotV2 =>
    typeof value === 'object' &&
    value !== null &&
    (value as { schemaVersion?: unknown }).schemaVersion === 2;
