import Link from 'next/link';
import { Plus, Users } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { DASHBOARD_TEXT } from '../../consts/dashboard.const';
import type { ClientStats } from '../../model';

const TEXT = DASHBOARD_TEXT.clients;

interface ClientsCardProps {
    stats: ClientStats;
    isLoading: boolean;
    isError: boolean;
}

/** Сколько клиентов всего и сколько из них действует; переход к списку. */
export const ClientsCard = ({ stats, isLoading, isError }: ClientsCardProps) => (
    <SectionCard title={TEXT.title} description={TEXT.description}>
        {isLoading && (
            <p className="text-sm text-muted-foreground">{TEXT.loading}</p>
        )}
        {isError && <p className="text-sm text-destructive">{TEXT.loadError}</p>}
        {!isLoading && !isError && (
            <div>
                <p className="text-sm text-muted-foreground">{TEXT.total}</p>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">
                    {TEXT.details(stats)}
                </p>
            </div>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild>
                <Link href="/client">
                    <Users className="size-4" />
                    {TEXT.all}
                </Link>
            </Button>
            <Button asChild variant="outline">
                <Link href="/client/new">
                    <Plus className="size-4" />
                    {TEXT.add}
                </Link>
            </Button>
        </div>
    </SectionCard>
);
