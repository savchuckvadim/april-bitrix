'use client';

import type { AdminPortalResponseDto } from '@workspace/nest-admin-api';
import { KpiDayStoreCard } from '@/modules/entities/portal/kpi-day-store';
import { KpiSheetCard } from '@/modules/entities/portal/kpi-sheet';
import { KpiTaskStoreCard } from '@/modules/entities/portal/kpi-task-store';
import { AutomationCard } from './cards/AutomationCard';
import { ConnectionCard } from './cards/ConnectionCard';
import { LinksCard } from './cards/LinksCard';
import { LoadCard } from './cards/LoadCard';
import { SupportCard } from './cards/SupportCard';
import { TranscriptionSpendCard } from './cards/TranscriptionSpendCard';
import { WidgetsCard } from './cards/WidgetsCard';
import { OverviewHeader } from './OverviewHeader';
import { OverviewTiles } from './OverviewTiles';

/**
 * Сводка портала в админке: шапка со ссылкой на сам портал, показатели,
 * подключение и виджеты, нагрузка и ошибки, поддержка, AI и хуки,
 * хранилище KPI по дням, задачи группы обзвона в нашей базе, запись KPI в
 * Google-таблицу клиента, полезные
 * ссылки. Каждая карточка грузит свои данные сама — одна упавшая ручка
 * не ломает страницу.
 */
export const PortalOverview = ({ portal }: { portal: AdminPortalResponseDto }) => {
    const domain = portal.domain ?? '';
    return (
        <div className="space-y-4">
            <OverviewHeader portal={portal} />
            {domain && <OverviewTiles portalId={portal.id} domain={domain} />}
            <div className="grid gap-4 lg:grid-cols-2">
                <ConnectionCard portal={portal} />
                <WidgetsCard portalId={portal.id} />
                {domain && <LoadCard portalId={portal.id} domain={domain} />}
                {domain && <SupportCard domain={domain} />}
                {domain && <AutomationCard portalId={portal.id} domain={domain} />}
                {domain && <TranscriptionSpendCard portalId={portal.id} domain={domain} />}
            </div>
            {domain && <KpiDayStoreCard portalId={portal.id} domain={domain} />}
            {domain && <KpiTaskStoreCard portalId={portal.id} domain={domain} />}
            {domain && <KpiSheetCard portalId={portal.id} domain={domain} />}
            {domain && <LinksCard portalId={portal.id} domain={domain} />}
        </div>
    );
};
