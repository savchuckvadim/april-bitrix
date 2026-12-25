import Link from 'next/link';
import { ArrowRight, Users } from 'lucide-react';
import type { ClientResponseDto } from '@workspace/nest-admin-api';
import { ToneBadge } from '@workspace/april-ui/badges';
import { Button } from '@workspace/ui/components/button';
import { DASHBOARD_TEXT } from '../../consts/dashboard.const';

const TEXT = DASHBOARD_TEXT.recent;

/** Клиент в списке последних: имя, email, действует ли, переход к нему. */
export const RecentClientRow = ({ client }: { client: ClientResponseDto }) => (
    <li className="flex items-center justify-between gap-4 rounded-lg border p-4 transition-colors hover:bg-accent">
        <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Users className="size-5 text-primary" />
            </div>
            <div className="min-w-0">
                <p className="font-medium">{client.name}</p>
                <p className="text-sm text-muted-foreground">
                    {client.email || TEXT.noEmail}
                </p>
            </div>
        </div>
        <div className="flex items-center gap-2">
            <ToneBadge tone={client.is_active ? 'success' : 'muted'} size="sm">
                {client.is_active ? TEXT.active : TEXT.inactive}
            </ToneBadge>
            <Button asChild variant="ghost" size="sm">
                <Link href={`/client/${client.id}`} aria-label={TEXT.open}>
                    <ArrowRight className="size-4" />
                </Link>
            </Button>
        </div>
    </li>
);
