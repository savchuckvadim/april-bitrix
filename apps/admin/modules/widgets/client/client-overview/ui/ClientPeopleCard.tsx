import { SectionCard } from '@workspace/april-ui/surfaces';
import type { ClientOverviewPerson } from '@/modules/entities/client';
import { ClientPersonItem } from './ClientPersonItem';

/** Учётки организации: у кого, где и какая роль; без доступа — тоже видны. */
export const ClientPeopleCard = ({ people }: { people: ClientOverviewPerson[] }) => (
    <SectionCard
        title="Люди"
        description="Учётки кабинета организации. Завести человека, сменить роль или снять доступ — в разделе «Сотрудники» портала."
    >
        {people.length === 0 ? (
            <p className="text-sm text-muted-foreground">
                Учёток пока нет — откройте портал → «Сотрудники» → «Завести».
            </p>
        ) : (
            <ul className="space-y-2">
                {people.map(person => (
                    <ClientPersonItem key={person.userId} person={person} />
                ))}
            </ul>
        )}
    </SectionCard>
);
