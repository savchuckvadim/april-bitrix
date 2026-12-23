import type { ReportSnapshotKind } from '../consts/report-snapshot.consts';

/** Чей снимок: портал и реальный пользователь фрейма. */
export interface SnapshotIdentity {
    domain: string;
    userId: number;
}

/** Что лежит в хранилище: ключ запроса и данные ответа на него. */
export interface SnapshotRecord<T> {
    requestKey: string;
    value: T;
}

/** Прочитанный снимок — со временем записи (ms epoch). */
export interface StoredSnapshot<T> extends SnapshotRecord<T> {
    savedAt: number;
}

/**
 * Снимок на экране: свежий расчёт идёт (refreshing) или не удался (failed) —
 * тогда показаны цифры прошлого раза, и об этом надо сказать прямо.
 */
export type ShownSnapshotPhase = 'refreshing' | 'failed';

export interface ShownSnapshot {
    requestKey: string;
    savedAt: number;
    phase: ShownSnapshotPhase;
}

export type ReportSnapshotState = Record<ReportSnapshotKind, ShownSnapshot | null>;
