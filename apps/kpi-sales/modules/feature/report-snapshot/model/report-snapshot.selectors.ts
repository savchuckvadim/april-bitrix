import type { RootState } from '@/modules/app/model/store';
import type { ReportSnapshotKind } from '../consts/report-snapshot.consts';

/** Показаны ли сейчас цифры вида из снимка (свежий расчёт ещё не пришёл). */
export const selectIsSnapshotShown =
    (kind: ReportSnapshotKind) =>
    (state: RootState): boolean =>
        state.reportSnapshot[kind] !== null;
