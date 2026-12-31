import type { RootState } from '@/modules/app/model/store';
// прямыми путями: баррель слепка тянет лишнее
import type { V1Record } from '../../snapshot/lib/v1/types';
import { parseSnapshotV2 } from '../../snapshot/lib/v2/serialize';
import { toSnapshotBody } from '../../snapshot/lib/v2/snapshot-body.util';
import { readSnapshotProvider } from '../../snapshot/lib/v2/snapshot-provider.util';
import { buildCurrentSnapshotV2 } from '../../snapshot/model/SnapshotThunk';
import type { SnapshotProvider } from '../../snapshot/model/types';

/**
 * Сборка открытого периода с экрана в том же виде, в каком её отдал бы сервер:
 * строки, поставщик, черновики документов. Строк нет — null.
 */
export const parkedBuildOf = (state: RootState): V1Record | null => {
    const snapshot = buildCurrentSnapshotV2(state, { withDocuments: true });
    if (!snapshot) return null;
    const { domain, dealId, serviceSmartId } = snapshot;
    return { ...toSnapshotBody(snapshot), domain, dealId, serviceSmartId };
};

/** Поставщик, с которым из периода ушли. */
export const parkedProviderOf = (parked: V1Record | undefined): SnapshotProvider | null => {
    const snapshot = parseSnapshotV2(parked?.rows);
    return snapshot ? readSnapshotProvider(snapshot) : null;
};
