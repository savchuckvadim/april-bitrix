import { readSwrCache, writeSwrCache } from '@workspace/api/swr-cache';
import {
    REPORT_SNAPSHOT_MAX_AGE_MS,
    type ReportSnapshotKind,
} from '../consts/report-snapshot.consts';
import type {
    SnapshotIdentity,
    SnapshotRecord,
    StoredSnapshot,
} from '../model/report-snapshot.types';
import { buildSnapshotStorageKey } from './snapshot-identity.util';
import { isSnapshotFresh, isSnapshotRecord } from './snapshot-record.util';

/**
 * Снимки в хранилище браузера — через общий swr-cache api-пакета: он сам
 * выбирает IndexedDB, иначе localStorage, иначе работает без хранилища
 * (старый браузер, приватный режим, запрет доступа). Отсюда наружу не
 * выходит ни одна ошибка: без снимка приложение работает как раньше.
 *
 * Сам «отдай старое, обнови в фоне» swr-cache (resolve) здесь не нужен:
 * свежий расчёт идёт всегда и своей дорогой, а его неудача должна быть
 * видна (снимок не висит под «обновляем…»).
 */

/** Снимок вида для пользователя; нет, чужой формы или старше 7 суток — null. */
export const readSnapshot = async (
    kind: ReportSnapshotKind,
    identity: SnapshotIdentity,
    now: () => number = Date.now,
): Promise<StoredSnapshot<unknown> | null> => {
    try {
        const entry = await readSwrCache<unknown>(
            buildSnapshotStorageKey(kind, identity),
            { maxAgeMs: REPORT_SNAPSHOT_MAX_AGE_MS },
        );
        if (!entry || !isSnapshotRecord(kind, entry.value)) return null;
        if (!isSnapshotFresh(entry.savedAt, now())) return null;
        return {
            requestKey: entry.value.requestKey,
            value: entry.value.value,
            savedAt: entry.savedAt,
        };
    } catch (error) {
        console.warn('[report-snapshot] снимок не прочитался', error);
        return null;
    }
};

/** Записать снимок; false — хранилища нет или оно отказало (не ошибка). */
export const writeSnapshot = async (
    kind: ReportSnapshotKind,
    identity: SnapshotIdentity,
    record: SnapshotRecord<unknown>,
): Promise<boolean> => {
    try {
        return await writeSwrCache(
            buildSnapshotStorageKey(kind, identity),
            record,
        );
    } catch (error) {
        console.warn('[report-snapshot] снимок не записался', error);
        return false;
    }
};
