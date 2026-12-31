import { isBitrixAccessDenied } from '@bitrix/index';
import type { PBXField, Portal } from '../../portal/model/dto';
// прямым путём: баррель слепка тянет его thunk'и
import { SnapshotHelper } from '../../snapshot/lib/api/snapshot-helper';
import type { V1Record } from '../../snapshot/lib/v1/types';
import { withAttempts } from '@/modules/shared/lib/with-attempts.util';
import { loadServiceOfferFields } from './service-offer-fields.util';
import { serviceOfferValuesOf } from './service-offer-values.util';
import { ServiceOfferItemMissingError, readServiceOfferItem } from './service/service-offer-item.service';

const snapshotHelper = new SnapshotHelper();

export interface NextPeriodSource {
    domain: string;
    dealId: number;
    smartId: number | null;
    entityTypeId: number;
    portal: Portal | null;
}

export interface NextPeriod {
    record: V1Record | null;
    /** Элемент смарта; null — его ещё нет, создаст первое сохранение периода */
    smartId: number | null;
    fields: PBXField[];
    values: Record<string, unknown>;
    /** Элемент сотруднику закрыт: периоду остаётся слепок, полей у него как будто нет */
    isItemDenied: boolean;
}

/**
 * Элемент смарта, под которым записан слепок следующего периода; его нет —
 * null. Элемент удалили и завели новый — у сделки два слепка, действует последний.
 */
export const latestServiceSmartId = (records: readonly V1Record[]): number | null =>
    Math.max(0, ...records.map(record => Number(record.serviceSmartId) || 0)) || null;

const listServiceSmartId = async (domain: string, dealId: number): Promise<number | null> =>
    latestServiceSmartId(await snapshotHelper.listSnapshots(domain, dealId));

/**
 * Запись периода. Своей записи у него нет — бэк отвечает записью другого, а чужая
 * сборка с чужими документами периоду не годится: null.
 */
const loadRecord = async (domain: string, dealId: number, smartId: number | null): Promise<V1Record | null> => {
    const record = await withAttempts(() => snapshotHelper.getSnapshot(domain, dealId, smartId ?? undefined));
    return record && (Number(record.serviceSmartId) || null) === smartId ? record : null;
};

/** Слепок действующего комплекта: запись самой сделки. */
export const loadCurrentPeriod = (domain: string, dealId: number): Promise<V1Record | null> =>
    loadRecord(domain, dealId, null);

type ItemRead = { item: Record<string, unknown> } | 'missing' | 'denied';

const readItem = async (entityTypeId: number, smartId: number): Promise<ItemRead> => {
    try {
        return { item: await readServiceOfferItem({ entityTypeId, smartId }) };
    } catch (error) {
        // удалённый и закрытый от сотрудника элемент читать повторно незачем
        if (error instanceof ServiceOfferItemMissingError) return 'missing';
        if (isBitrixAccessDenied(error)) return 'denied';
        throw error;
    }
};

/**
 * Всё, что нужно открыть следующий период: поля смарта, его элемент и слепок.
 * Ничего в сторе не меняет: не прочиталось хоть что-то — период остаётся
 * прежним. Элемент удалили в Битриксе — сборка берётся из слепка, а поля
 * документов начинаются пустыми: сохранение заведёт новый элемент. Элемент
 * сотруднику закрыт — период открывается по слепку, введённое в поля остаётся в
 * нём же: сделку и элемент пишет бэк, ему права сотрудника не нужны.
 */
export const loadNextPeriod = async ({
    domain,
    dealId,
    smartId: knownSmartId,
    entityTypeId,
    portal,
}: NextPeriodSource): Promise<NextPeriod> => {
    const readPeriod = async (): Promise<Pick<NextPeriod, 'record' | 'smartId'> & { read: ItemRead }> => {
        // вход мог не прочитать список, или период сохранили в другой вкладке: второй элемент не заводим
        const known = knownSmartId ?? (await withAttempts(() => listServiceSmartId(domain, dealId)));
        if (!known) return { record: null, smartId: null, read: 'missing' };
        const [record, read] = await Promise.all([
            loadRecord(domain, dealId, known),
            withAttempts(() => readItem(entityTypeId, known)),
        ]);
        return { record, smartId: read === 'missing' ? null : known, read };
    };
    const [fields, { record, smartId, read }] = await Promise.all([
        withAttempts(() => loadServiceOfferFields(domain, portal)),
        readPeriod(),
    ]);
    if (read === 'denied') return { record, smartId, fields: [], values: {}, isItemDenied: true };
    const values = read === 'missing' ? {} : serviceOfferValuesOf(fields, read.item);
    return { record, smartId, fields, values, isItemDenied: false };
};
