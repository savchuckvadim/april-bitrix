import {
    REPORT_SNAPSHOT_MAX_AGE_MS,
    type ReportSnapshotKind,
} from '../consts/report-snapshot.consts';
import type { SnapshotRecord } from '../model/report-snapshot.types';

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

/**
 * Годится ли значение вида к показу: строки отчёта и звонков — непустой
 * массив (пустой снимок показал бы «Нет данных» под «обновляем…»), дайджест —
 * объект ответа.
 */
export const isSnapshotValue = (
    kind: ReportSnapshotKind,
    value: unknown,
): boolean =>
    kind === 'digest'
        ? isObject(value) && !Array.isArray(value)
        : Array.isArray(value) && value.length > 0;

/** Запись хранилища нашей формы: ключ запроса и годное значение вида. */
export const isSnapshotRecord = (
    kind: ReportSnapshotKind,
    raw: unknown,
): raw is SnapshotRecord<unknown> =>
    isObject(raw) &&
    typeof raw.requestKey === 'string' &&
    raw.requestKey.length > 0 &&
    isSnapshotValue(kind, raw.value);

/** Снимок не старше срока хранения (7 суток). */
export const isSnapshotFresh = (
    savedAt: number,
    now: number,
    maxAgeMs: number = REPORT_SNAPSHOT_MAX_AGE_MS,
): boolean => Number.isFinite(savedAt) && now - savedAt <= maxAgeMs;
