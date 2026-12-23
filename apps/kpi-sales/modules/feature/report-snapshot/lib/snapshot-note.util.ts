import { format } from 'date-fns';
import type { ReportSnapshotKind } from '../consts/report-snapshot.consts';
import type {
    ReportSnapshotState,
    ShownSnapshot,
} from '../model/report-snapshot.types';

/** Где стоит подпись: шапка отчёта (события и звонки) или дайджест. */
export type SnapshotNoteScope = 'report' | 'digest';

/** Подпись снимка: текст и тон (обычная или предупреждение). */
export interface SnapshotNoteView {
    tone: 'muted' | 'warning';
    text: string;
}

/** Тексты подписи — по-русски, без кодов. */
export const SNAPSHOT_NOTE_TEXT = {
    refreshing: (at: string) => `Цифры на ${at} — обновляем…`,
    failed: (at: string) => `Не удалось обновить, показаны цифры на ${at}`,
} as const;

/** «21.12 18:40» — время записи снимка по часам браузера. */
export const formatSnapshotTime = (savedAt: number): string =>
    format(new Date(savedAt), 'dd.MM HH:mm');

/**
 * Какие снимки относятся к месту подписи: в шапке отчёта — нужные вкладке
 * события и звонки, в дайджесте — сам дайджест.
 */
export const snapshotKindsFor = (
    scope: SnapshotNoteScope,
    needs: { events: boolean; callings: boolean },
): ReportSnapshotKind[] => {
    if (scope === 'digest') return ['digest'];
    const kinds: ReportSnapshotKind[] = [];
    if (needs.events) kinds.push('report');
    if (needs.callings) kinds.push('calling');
    return kinds;
};

const oldest = (items: readonly ShownSnapshot[]): number =>
    Math.min(...items.map(item => item.savedAt));

/**
 * Подпись по показанным снимкам: нет ни одного — подписи нет. Хоть один
 * свежий расчёт не удался — предупреждение с временем его снимка; иначе
 * «обновляем…» с временем самого старого из показанных.
 */
export const resolveSnapshotNote = (
    kinds: readonly ReportSnapshotKind[],
    shown: ReportSnapshotState,
): SnapshotNoteView | null => {
    const items = kinds
        .map(kind => shown[kind])
        .filter((item): item is ShownSnapshot => item !== null);
    if (!items.length) return null;

    const failed = items.filter(item => item.phase === 'failed');
    if (failed.length) {
        return {
            tone: 'warning',
            text: SNAPSHOT_NOTE_TEXT.failed(formatSnapshotTime(oldest(failed))),
        };
    }
    return {
        tone: 'muted',
        text: SNAPSHOT_NOTE_TEXT.refreshing(formatSnapshotTime(oldest(items))),
    };
};

/**
 * Подпись для места на экране. Пока запрос нового периода после стрелок ещё
 * не ушёл (~400 мс), в шапке отчёта подписи нет: период в шапке уже новый,
 * а снимок — прежнего.
 */
export const resolveScopeSnapshotNote = (params: {
    scope: SnapshotNoteScope;
    needs: { events: boolean; callings: boolean };
    shown: ReportSnapshotState;
    isPeriodRequestScheduled: boolean;
}): SnapshotNoteView | null => {
    const { scope, needs, shown, isPeriodRequestScheduled } = params;
    if (scope === 'report' && isPeriodRequestScheduled) return null;
    return resolveSnapshotNote(snapshotKindsFor(scope, needs), shown);
};
