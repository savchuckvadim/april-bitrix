import type { SnapshotV2 } from '../../model/types';

/** Запись слепка без адреса: под какую сделку она ляжет, решает отправитель. */
export interface SnapshotBody {
    userId: number | null;
    templateId: number | null;
    /** Сериализованный SnapshotV2: колонка rows */
    rows: string;
}

export const toSnapshotBody = (snapshot: SnapshotV2): SnapshotBody => ({
    userId: snapshot.userId,
    templateId: snapshot.templateId,
    rows: JSON.stringify(snapshot),
});
