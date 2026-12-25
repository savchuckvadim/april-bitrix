import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ClientResponseDto } from '@workspace/nest-admin-api';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { DASHBOARD_TEXT } from '../../consts/dashboard.const';
import { RecentClientRow } from './RecentClientRow';

const TEXT = DASHBOARD_TEXT.recent;

/** Последние добавленные клиенты; пока их нет — блока нет. */
export const RecentClientsCard = ({
    clients,
}: {
    clients: ClientResponseDto[];
}) => {
    if (clients.length === 0) return null;

    return (
        <SectionCard
            title={TEXT.title}
            description={TEXT.description}
            actions={
                <Button asChild variant="ghost" size="sm">
                    <Link href="/client">
                        {TEXT.all}
                        <ArrowRight className="size-4" />
                    </Link>
                </Button>
            }
        >
            <ul className="space-y-4">
                {clients.map(client => (
                    <RecentClientRow key={client.id} client={client} />
                ))}
            </ul>
        </SectionCard>
    );
};
