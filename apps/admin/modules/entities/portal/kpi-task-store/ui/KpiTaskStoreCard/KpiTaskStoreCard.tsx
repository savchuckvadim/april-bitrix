'use client';

import { useMemo } from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { KPI_TASK_STORE_TEXT } from '../../consts/kpi-task-store.const';
import { useKpiTaskStoreStatus } from '../../lib/hooks/use-kpi-task-store';
import { kpiTaskStoreErrorText } from '../../lib/kpi-task-store-error';
import { kpiTaskStoreFacts } from '../../lib/kpi-task-store-view';
import { KpiTaskStoreActions } from './components/KpiTaskStoreActions';
import { KpiTaskStoreFacts } from './components/KpiTaskStoreFacts';
import { KpiTaskStoreSettingsHint } from './components/KpiTaskStoreSettingsHint';

const T = KPI_TASK_STORE_TEXT;

/**
 * «Задачи в нашей базе» в карточке портала: режим и интервал дочитки (их
 * меняют в настройках приложения портала — здесь только подсказка и
 * ссылка), группа обзвона, сколько задач в базе, открытых и просроченных
 * сейчас, отметки дочитки и перечиток, итог последнего прохода и ошибка;
 * кнопки «Перечитать открытые» и «Перечитать все» с подтверждением. Только
 * суперпользователю (ручки бэка закрыты ролью).
 */
export const KpiTaskStoreCard = ({
    portalId,
    domain,
}: {
    portalId: number;
    domain: string;
}) => {
    const { data, isLoading, error } = useKpiTaskStoreStatus(domain);
    const facts = useMemo(() => (data ? kpiTaskStoreFacts(data) : []), [data]);

    return (
        <SectionCard title={T.title} description={T.description}>
            <div className="space-y-3">
                {isLoading && (
                    <p className="text-sm text-muted-foreground">{T.loading}</p>
                )}
                {error && (
                    <p className="text-sm text-destructive">
                        {T.loadError}: {kpiTaskStoreErrorText(error)}
                    </p>
                )}
                {data && (
                    <>
                        <KpiTaskStoreFacts facts={facts} />
                        {!data.sync && (
                            <p className="text-sm text-muted-foreground">
                                {T.noSync}
                            </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                            {T.timeNote}
                        </p>
                    </>
                )}
                <KpiTaskStoreSettingsHint portalId={portalId} />
                <KpiTaskStoreActions domain={domain} />
            </div>
        </SectionCard>
    );
};
