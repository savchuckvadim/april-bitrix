import Link from 'next/link';
import { SectionCard } from '@workspace/april-ui/surfaces';
import type { ClientOverviewPerson } from '@/modules/entities/client';
import { roleTitle } from '@/modules/entities/portal/cabinet';
import { portalPeopleHref } from '@/modules/entities/portal/people/consts/people-routes.const';

/** Люди организации с доступом к кабинетам: кто, где и с какой ролью. */
export const ClientPeopleCard = ({ people }: { people: ClientOverviewPerson[] }) => (
    <SectionCard
        title="Люди"
        description="Учётки кабинета организации. Завести человека, сменить роль или снять доступ — на вкладке «Сотрудники» портала."
    >
        {people.length === 0 ? (
            <p className="text-sm text-muted-foreground">
                Доступов пока нет — откройте портал → «Сотрудники» → «Завести».
            </p>
        ) : (
            <ul className="space-y-2">
                {people.map(person => (
                    <li key={person.userId} className="text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{person.name}</span>
                            {person.email && <span className="text-muted-foreground">{person.email}</span>}
                            <span className={person.hasPassword ? 'text-xs text-muted-foreground' : 'text-xs text-warning'}>
                                {person.hasPassword ? 'пароль задан' : 'пароль не задан'}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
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
                ))}
            </ul>
        )}
    </SectionCard>
);
