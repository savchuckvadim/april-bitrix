import { parseSnapshotV2, restoreV2 } from '../../snapshot/lib/v2/serialize';
import type { ComplectVariantRecordDto } from '../model/dto';
import type { BuildLike } from './same-build.util';

/**
 * Сборка из записи варианта: тем же путём, каким слепок раскладывается по
 * состоянию (restoreV2), чтобы сравнение с живой сборкой шло в одних терминах.
 * Запись старого формата (v1) или битая — null: сравнивать не с чем.
 */
export const buildOfRecord = (record: ComplectVariantRecordDto): BuildLike | null => {
    const snapshot = parseSnapshotV2(record.rows);
    if (!snapshot) return null;
    const { regionCode, general, alternative } = restoreV2(snapshot);
    return { regionCode, general, alternative };
};
