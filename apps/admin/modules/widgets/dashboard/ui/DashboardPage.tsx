'use client';

import { ALL_CLIENTS_PARAMS } from '@/modules/entities/client/consts/client.const';
import { useClients } from '@/modules/entities/client/lib/hooks';
import {
    DASHBOARD_TEXT as TEXT,
    RECENT_CLIENTS_LIMIT,
} from '../consts/dashboard.const';
import { clientStats } from '../lib/client-stats';
import { recentClients } from '../lib/recent-clients';
import { ClientsCard } from './components/ClientsCard';
import { ConnectClientCard } from './components/ConnectClientCard';
import { GuidesCard } from './components/GuidesCard';
import { RecentClientsCard } from './components/RecentClientsCard';
import { UnfinishedCard } from './components/UnfinishedCard';

/**
 * Главная админки: как подключить клиента, что не доделано, путеводители,
 * сколько клиентов и кто добавлен последним.
 */
export const DashboardPage = () => {
    const { data, isLoading, isError } = useClients(ALL_CLIENTS_PARAMS);
    const clients = Array.isArray(data) ? data : [];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{TEXT.title}</h1>
                <p className="text-muted-foreground">{TEXT.subtitle}</p>
            </div>

            <ConnectClientCard />

            <UnfinishedCard />

            <div className="grid gap-4 md:grid-cols-2">
                <GuidesCard />
                <ClientsCard
                    stats={clientStats(clients)}
                    isLoading={isLoading}
                    isError={isError}
                />
            </div>

            <RecentClientsCard
                clients={recentClients(clients, RECENT_CLIENTS_LIMIT)}
            />
        </div>
    );
};
