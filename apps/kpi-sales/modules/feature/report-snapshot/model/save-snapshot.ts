import { runWhenIdle } from '@/modules/shared/lib/resource-hints/run-when-idle.util';
import type { ReportSnapshotKind } from '../consts/report-snapshot.consts';
import {
    resolveSnapshotIdentity,
    type SnapshotAppContext,
} from '../lib/snapshot-identity.util';
import { isSnapshotValue } from '../lib/snapshot-record.util';
import { writeSnapshot } from '../lib/snapshot-storage';
import {
    isOpeningKey,
    rememberWrittenSnapshot,
    wasSnapshotApplied,
} from './snapshot-memory';

/**
 * Свежий ответ вида пришёл — сохранить его снимком для следующего открытия.
 *
 * Не пишется: показ самого снимка; публичная ссылка и «Смотреть как…»;
 * не ключ открытия (пролистанный период или день); пустые строки. Запись —
 * в простое браузера: сериализация ответа в сотни килобайт не должна
 * отнимать кадр у отрисовки свежих цифр.
 */
export const saveSnapshot = (
    kind: ReportSnapshotKind,
    app: SnapshotAppContext,
    requestKey: string,
    value: unknown,
    now: () => number = Date.now,
): void => {
    if (wasSnapshotApplied(value)) return;
    if (!isOpeningKey(kind, requestKey)) return;
    if (!isSnapshotValue(kind, value)) return;
    const identity = resolveSnapshotIdentity(app);
    if (!identity) return;

    rememberWrittenSnapshot(kind, identity, {
        requestKey,
        value,
        savedAt: now(),
    });
    runWhenIdle(() => {
        void writeSnapshot(kind, identity, { requestKey, value });
    });
};
