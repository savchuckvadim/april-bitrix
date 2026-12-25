'use client';

import { PEOPLE_TEXT as TEXT } from '../../../consts/people.const';
import { usePeopleActions } from '../../../lib/hooks/use-people-actions';
import { usePeopleFilter } from '../../../lib/hooks/use-people-filter';
import { useRefreshPeople } from '../../../lib/hooks/use-people';
import type { PeopleResponse } from '../../../model';
import { PeopleDialogs } from './dialogs/PeopleDialogs';
import { EmployeesErrorNotice } from './EmployeesErrorNotice';
import { PeopleLinks } from './PeopleLinks';
import { PeopleTable } from './PeopleTable';
import { PeopleToolbar } from './PeopleToolbar';

interface PeopleContentProps {
    portalId: number;
    data: PeopleResponse;
}

/** Загруженный экран: поиск и отбор, таблица, окна действий. */
export const PeopleContent = ({ portalId, data }: PeopleContentProps) => {
    const { people, lists, employeesError } = data;
    const filter = usePeopleFilter(people);
    const actions = usePeopleActions(portalId, lists);
    const refresh = useRefreshPeople(portalId);

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <PeopleToolbar
                filter={filter}
                isRefreshing={refresh.isPending}
                onRefresh={() => refresh.mutate()}
                onEnrollSelected={() =>
                    actions.setDialog({
                        kind: 'enrollBatch',
                        people: filter.selected,
                    })
                }
            />
            {employeesError !== null && (
                <EmployeesErrorNotice reason={employeesError} />
            )}
            {filter.visible.length > 0 ? (
                <PeopleTable
                    filter={filter}
                    lists={lists}
                    employeesLoaded={employeesError === null}
                    actions={actions}
                />
            ) : (
                <p className="text-sm text-muted-foreground">
                    {people.length === 0 ? TEXT.empty : TEXT.nothingFound}
                </p>
            )}
            <PeopleLinks portalId={portalId} />
            <PeopleDialogs
                portalId={portalId}
                lists={lists}
                actions={actions}
            />
        </div>
    );
};
