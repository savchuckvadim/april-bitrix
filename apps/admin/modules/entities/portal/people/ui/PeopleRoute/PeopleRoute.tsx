'use client';

import { useParams } from 'next/navigation';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { parsePortalIdParam } from '@/modules/entities/hooks/lib/hooks-view';
import { PEOPLE_TEXT as TEXT } from '../../consts/people.const';
import { PeoplePanel } from '../PeoplePanel/PeoplePanel';

/**
 * Вкладка «Сотрудники» на странице с `[portalId]` в адресе; key — у другого
 * портала поиск и отметки начинаются заново.
 */
export const PeopleRoute = () => {
    const params = useParams<{ portalId: string }>();
    const portalId = parsePortalIdParam(params.portalId);

    if (portalId === undefined) {
        return (
            <p className="text-sm text-muted-foreground">{TEXT.invalidId}</p>
        );
    }

    return (
        <SectionCard title={TEXT.title} description={TEXT.description}>
            <PeoplePanel key={portalId} portalId={portalId} />
        </SectionCard>
    );
};
