import type { RootState } from '@/modules/app/model/store';
import { selectTeamAirtimeStatus } from '@/modules/entities/airtime/model/airtime.selectors';
import {
    buildAirtimeColumnData,
    type AirtimeColumnData,
} from '../../merged-kpi-calling-report/lib/airtime-column.util';
import { selectMergedAirtimeEnabled } from '../../merged-kpi-calling-report/model/merged-airtime.selectors';
import { DOWNLOAD_TEXTS } from '../lib/download.texts';

/** Эфирное время для Excel объединённого отчёта; колонка выключена — undefined. */
export const selectExcelAirtime = (
    state: RootState,
): AirtimeColumnData | undefined =>
    selectMergedAirtimeEnabled(state)
        ? buildAirtimeColumnData(
              selectTeamAirtimeStatus(state),
              state.airtime.team.data,
          )
        : undefined;

/** Колонка должна быть, но данных нет — сказать об этом; иначе null. */
export const airtimeNotice = (
    airtime: AirtimeColumnData | undefined,
): string | null =>
    airtime && airtime.status !== 'ready' ? DOWNLOAD_TEXTS.airtimeNotLoaded : null;
