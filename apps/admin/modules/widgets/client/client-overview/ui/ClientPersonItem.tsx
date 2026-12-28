import Link from 'next/link';
import { TONE_TEXT } from '@workspace/april-ui/tones';
import { cn } from '@workspace/ui/lib/utils';
import type { ClientOverviewPerson } from '@/modules/entities/client';
import { emailMark, roleTitle } from '@/modules/entities/portal/cabinet';
import { portalPeopleHref } from '@/modules/entities/portal/people/consts/people-routes.const';

/** Человек организации: пароль, почта и роли на порталах. */
export const ClientPersonItem = ({ person }: { person: ClientOverviewPerson }) => {
    const email = emailMark(person);

    return (
        <li className="text-sm">
            <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{person.name}</span>
                {person.email && <span className="text-muted-foreground">{person.email}</span>}
                <span className={person.hasPassword ? 'text-xs text-muted-foreground' : 'text-xs text-warning'}>
                    {person.hasPassword ? 'пароль задан' : 'пароль не задан'}
                </span>
                {email && <span className={cn('text-xs', TONE_TEXT[email.tone])}>{email.label}</span>}
            </div>
            <p className="text-xs text-muted-foreground">
                {person.portals.length === 0 && 'К порталам этой организации доступа нет'}
                {person.portals.map((portal, index) => (
                    <span key={portal.portalId}>
                        {index > 0 ? ', ' : ''}
                        <Link href={portalPeopleHref(portal.portalId)} className="hover:underline">
                            {portal.domain ?? `портал #${portal.portalId}`}
                        </Link>{' '}
                        — {roleTitle(portal.role)}
                    </span>
                ))}
            </p>
        </li>
    );
};
