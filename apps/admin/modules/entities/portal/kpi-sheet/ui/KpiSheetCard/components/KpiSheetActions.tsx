'use client';

import { useRouter } from 'next/navigation';
import { AButton } from '@workspace/april-ui';
import {
    KPI_SHEET_TEXT,
    kpiSheetSettingsHref,
} from '../../../consts/kpi-sheet.const';
import type { KpiSheetStatus, KpiSheetWriteResult } from '../../../model';
import { KpiSheetCheckAction } from './KpiSheetCheckAction';
import { KpiSheetWriteAction } from './KpiSheetWriteAction';

interface KpiSheetActionsProps {
    portalId: number;
    status: KpiSheetStatus;
    watching: boolean;
    onQueued: (result: KpiSheetWriteResult) => void;
}

/**
 * Кнопки карточки: «Проверить доступ», «Записать сейчас» и «Настройки» —
 * переход к группе Google-таблицы в настройках приложения портала. Без
 * таблицы проверка и запись недоступны — подсказка, где её задать.
 */
export const KpiSheetActions = ({
    portalId,
    status,
    watching,
    onQueued,
}: KpiSheetActionsProps) => {
    const router = useRouter();
    const noSpreadsheet = status.settings.spreadsheetId === null;

    return (
        <div className="space-y-3 border-t pt-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <KpiSheetCheckAction
                    domain={status.domain}
                    disabled={noSpreadsheet}
                />
                <span title={KPI_SHEET_TEXT.settingsHint}>
                    <AButton
                        title={KPI_SHEET_TEXT.settings}
                        size="small"
                        color="grey"
                        clickHendler={() =>
                            router.push(kpiSheetSettingsHref(portalId))
                        }
                    />
                </span>
            </div>
            <KpiSheetWriteAction
                domain={status.domain}
                backfillDays={status.settings.backfillDays}
                disabled={noSpreadsheet}
                watching={watching}
                onQueued={onQueued}
            />
            {noSpreadsheet && (
                <p className="text-xs text-muted-foreground">
                    {KPI_SHEET_TEXT.needSpreadsheet}
                </p>
            )}
        </div>
    );
};
