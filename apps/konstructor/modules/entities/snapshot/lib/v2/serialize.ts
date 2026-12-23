import { normalizeComposition, withClientRegion } from '../../../composition';
import type { RowSet } from '../../../row-set';
import type {
    InvoiceNumberOwner,
    RestoredState,
    SnapshotDocumentDrafts,
    SnapshotProvider,
    SnapshotV2,
} from '../../model/types';
import { isSnapshotV2 } from '../../model/types';
import {
    invoiceNumberOwnerFields,
    readInvoiceNumberOwner,
    readSnapshotProvider,
    snapshotProviderFields,
} from './snapshot-provider.util';

/**
 * Составы строк из записи до появления новых полей — с дефолтами. Слепок,
 * где блок «Региональное законодательство» включён без регионов (запись до
 * модели регионов), получает регион клиента: вес считается по регионам.
 */
const normalizeSet =
    (regionCode: string | null) =>
    (set: RowSet): RowSet => ({
        ...set,
        rows: set.rows.map(row =>
            row.composition
                ? {
                      ...row,
                      composition: withClientRegion(normalizeComposition(row.composition), regionCode),
                  }
                : row,
        ),
    });

export interface SerializeV2Input {
    state: Pick<
        RestoredState,
        | 'regionCode'
        | 'contractCode'
        | 'supplyCode'
        | 'general'
        | 'alternative'
        | 'templateId'
        | 'rqId'
        | 'pdf'
    > & {
        /** Налог, с которым посчитаны строки (context.withTax) */
        withTax?: boolean | null;
        /** Выбранный поставщик документов; null — не пишем (заготовка, список пуст) */
        provider?: SnapshotProvider | null;
        /** Чей номер счёта сейчас в сделке; null — неизвестно (заготовка, номера нет) */
        invoiceNumberOwner?: InvoiceNumberOwner | null;
        /** Черновики документов: только у слепка сделки, пусто — поля нет */
        documents?: SnapshotDocumentDrafts | null;
    };
    dealId: number | null;
    domain: string;
    userId: number | null;
    serviceSmartId?: number | null;
    savedAt: string;
}

/** Сериализация текущего состояния в слепок v2 (только его и пишем) */
export const serializeV2 = (input: SerializeV2Input): SnapshotV2 => ({
    schemaVersion: 2,
    dealId: input.dealId,
    domain: input.domain,
    userId: input.userId,
    serviceSmartId: input.serviceSmartId ?? null,
    regionCode: input.state.regionCode,
    contractCode: input.state.contractCode,
    supplyCode: input.state.supplyCode,
    general: input.state.general,
    alternative: input.state.alternative,
    templateId: input.state.templateId,
    rqId: input.state.rqId,
    // нетронутые умолчания не пишем: сделка пойдёт за выбором менеджера
    ...(input.state.pdf ? { pdf: input.state.pdf } : {}),
    ...(typeof input.state.withTax === 'boolean' ? { withTax: input.state.withTax } : {}),
    ...snapshotProviderFields(input.state.provider),
    ...invoiceNumberOwnerFields(input.state.invoiceNumberOwner),
    ...(input.state.documents ? { documents: input.state.documents } : {}),
    savedAt: input.savedAt,
});

/** Восстановление из слепка v2 */
export const restoreV2 = (snapshot: SnapshotV2): RestoredState => ({
    schemaVersion: 2,
    regionCode: snapshot.regionCode,
    contractCode: snapshot.contractCode,
    supplyCode: snapshot.supplyCode,
    general: normalizeSet(snapshot.regionCode)(snapshot.general),
    alternative: snapshot.alternative.map(normalizeSet(snapshot.regionCode)),
    templateId: snapshot.templateId,
    rqId: snapshot.rqId ?? null,
    pdf: snapshot.pdf ?? null,
    withTax: typeof snapshot.withTax === 'boolean' ? snapshot.withTax : null,
    provider: readSnapshotProvider(snapshot),
    invoiceNumberOwner: readInvoiceNumberOwner(snapshot),
    documents: snapshot.documents ?? null,
    warnings: [],
});

/**
 * Слепок v2 из колонки rows записи bx_document_deals; легаси-v1 или битый
 * JSON — null (v1 разбирает parse-v1).
 */
export const parseSnapshotV2 = (rows: string | null | undefined): SnapshotV2 | null => {
    if (!rows) return null;
    try {
        const parsed = JSON.parse(rows) as unknown;
        return isSnapshotV2(parsed) ? parsed : null;
    } catch {
        return null;
    }
};

export { isSnapshotV2 };
