import Link from 'next/link';
import {
    KPI_TASK_STORE_TEXT,
    kpiTaskStoreSettingsHref,
} from '../../../consts/kpi-task-store.const';

/** Где переключить режим и интервал: в настройках приложения портала. */
export const KpiTaskStoreSettingsHint = ({ portalId }: { portalId: number }) => (
    <p className="text-xs text-muted-foreground">
        {KPI_TASK_STORE_TEXT.settingsHint}{' '}
        <Link
            href={kpiTaskStoreSettingsHref(portalId)}
            className="text-primary hover:underline"
        >
            {KPI_TASK_STORE_TEXT.settingsLink}
        </Link>
    </p>
);
