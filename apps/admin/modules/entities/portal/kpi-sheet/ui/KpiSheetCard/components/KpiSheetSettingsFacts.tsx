import { ToneBadge } from '@workspace/april-ui/badges';
import { KPI_SHEET_TEXT } from '../../../consts/kpi-sheet.const';
import type { KpiSheetListState } from '../../../lib/kpi-sheet-list-view';
import {
    kpiSheetBackfillText,
    kpiSheetSpreadsheetView,
} from '../../../lib/kpi-sheet-view';
import type { KpiSheetSettings } from '../../../model';
import { KpiSheetFact as Fact } from '../../shared/KpiSheetFact';
import { KpiSheetLastWritten } from '../../shared/KpiSheetLastWritten';
import { KpiSheetPortalError } from '../../shared/KpiSheetPortalError';
import { KpiSheetSpreadsheetLink } from '../../shared/KpiSheetSpreadsheetLink';
import { KpiSheetListValue } from './KpiSheetListValue';

const F = KPI_SHEET_TEXT.facts;

interface KpiSheetSettingsFactsProps {
    settings: KpiSheetSettings;
    /** Строка портала из общего списка (последняя дата и ошибки) и его состояние. */
    list: KpiSheetListState;
}

/**
 * Настройки записи портала словами: таблица (ссылка в новой вкладке),
 * лист, ночная запись, каждый час сегодня, глубина ночной записи, а также
 * последняя записанная дата и ошибки записи за 31 день (из общего списка;
 * пока его нет — «загрузка…» или почему не загрузился).
 */
export const KpiSheetSettingsFacts = ({
    settings,
    list,
}: KpiSheetSettingsFactsProps) => (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <Fact label={F.spreadsheet}>
            <KpiSheetSpreadsheetLink view={kpiSheetSpreadsheetView(settings)} />
        </Fact>
        <Fact label={F.tab}>«{settings.tabName}»</Fact>
        <Fact label={F.enabled}>
            <ToneBadge
                tone={settings.enabled ? 'success' : 'muted'}
                variant="soft"
                size="sm"
            >
                {settings.enabled
                    ? KPI_SHEET_TEXT.enabledOn
                    : KPI_SHEET_TEXT.enabledOff}
            </ToneBadge>
        </Fact>
        <Fact label={F.todayHourly}>
            {settings.todayHourly ? KPI_SHEET_TEXT.yes : KPI_SHEET_TEXT.no}
        </Fact>
        <Fact label={F.backfill}>
            {kpiSheetBackfillText(settings.backfillDays)}
        </Fact>
        <Fact label={F.lastWritten}>
            <KpiSheetListValue
                state={list}
                render={item => <KpiSheetLastWritten item={item} />}
            />
        </Fact>
        <Fact label={F.lastError}>
            <KpiSheetListValue
                state={list}
                render={item => <KpiSheetPortalError item={item} />}
            />
        </Fact>
    </dl>
);
