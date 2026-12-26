import type { SnapshotV2 } from '../model/types';

/**
 * Отпечаток тела слепка для очереди записи: два сохранения одной сборки
 * отличаются только временем (`savedAt`), второе слать незачем.
 */
export const snapshotFingerprint = (snapshot: SnapshotV2): string => JSON.stringify({ ...snapshot, savedAt: null });
