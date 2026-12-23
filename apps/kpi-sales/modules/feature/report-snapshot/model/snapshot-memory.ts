import type { ReportSnapshotKind } from '../consts/report-snapshot.consts';
import { readSnapshot } from '../lib/snapshot-storage';
import type {
    SnapshotIdentity,
    StoredSnapshot,
} from './report-snapshot.types';

/**
 * Память снимков на время жизни страницы (вне стора, как память ключей
 * report-queue.util).
 *
 * Ключ открытия — первый запрос вида за сессию: его же приложение запросит
 * при следующем открытии (период и состав из сохранённого фильтра, сегодняшний
 * день у дайджеста). Снимок пишется только для него: пролистанные периоды и
 * дни не вытесняют снимок того, что откроется в следующий раз.
 */
const openingKeys: Record<ReportSnapshotKind, string | null> = {
    report: null,
    calling: null,
    digest: null,
};

/**
 * Значения, показанные из снимка. По ним слушатель записи отличает показ
 * снимка от свежего ответа: те же действия стора, но перезаписывать снимок
 * им самим нельзя — иначе «Цифры на …» молодели бы без нового расчёта.
 */
let appliedValues = new WeakSet<object>();

/** Прочитанные снимки: одно чтение хранилища на вид и пользователя. */
const reads = new Map<string, Promise<StoredSnapshot<unknown> | null>>();

const readKey = (kind: ReportSnapshotKind, identity: SnapshotIdentity) =>
    `${kind}|${identity.domain}|${identity.userId}`;

/** Запомнить ключ открытия вида — только первый за сессию. */
export const rememberOpeningKey = (
    kind: ReportSnapshotKind,
    requestKey: string,
): void => {
    if (openingKeys[kind] === null) openingKeys[kind] = requestKey;
};

export const isOpeningKey = (
    kind: ReportSnapshotKind,
    requestKey: string,
): boolean => openingKeys[kind] === requestKey;

export const markSnapshotApplied = (value: unknown): void => {
    if (typeof value === 'object' && value !== null) appliedValues.add(value);
};

export const wasSnapshotApplied = (value: unknown): boolean =>
    typeof value === 'object' && value !== null && appliedValues.has(value);

/**
 * Снимок вида: первое обращение читает хранилище, следующие берут уже
 * прочитанное (опрос очереди повторяет запрос каждые 7 с).
 */
export const loadSnapshot = (
    kind: ReportSnapshotKind,
    identity: SnapshotIdentity,
): Promise<StoredSnapshot<unknown> | null> => {
    const key = readKey(kind, identity);
    const known = reads.get(key);
    if (known) return known;
    const read = readSnapshot(kind, identity);
    reads.set(key, read);
    return read;
};

/** Записанное сейчас — следующий показ в этой сессии возьмёт его, а не прочитанное раньше. */
export const rememberWrittenSnapshot = (
    kind: ReportSnapshotKind,
    identity: SnapshotIdentity,
    snapshot: StoredSnapshot<unknown>,
): void => {
    reads.set(readKey(kind, identity), Promise.resolve(snapshot));
};

/** Сбросить память — для тестов. */
export const resetSnapshotMemory = (): void => {
    openingKeys.report = null;
    openingKeys.calling = null;
    openingKeys.digest = null;
    appliedValues = new WeakSet<object>();
    reads.clear();
};
