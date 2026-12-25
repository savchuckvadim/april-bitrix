'use client';

import { Checkbox } from '@workspace/ui/components/checkbox';
import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import {
    ENROLL_BATCH_LIMIT,
    ENROLL_TEXT,
} from '../../../consts/enroll.const';
import { PEOPLE_COLUMNS as COLUMNS } from '../../../consts/people.const';
import type { PeopleActions } from '../../../lib/hooks/use-people-actions';
import type { PeopleFilterState } from '../../../lib/hooks/use-people-filter';
import { canEnroll } from '../../../lib/view/person-actions.view';
import type { PeopleList } from '../../../model';
import { PersonRow } from './PersonRow';

interface PeopleTableProps {
    filter: PeopleFilterState;
    lists: readonly PeopleList[];
    /** false — Битрикс24 не ответил, о сотрудниках судить нельзя. */
    employeesLoaded: boolean;
    actions: PeopleActions;
}

/** Таблица людей: строка — человек. Флажок — только у тех, кого можно завести. */
export const PeopleTable = ({
    filter,
    lists,
    employeesLoaded,
    actions,
}: PeopleTableProps) => {
    const isFull = filter.selectedKeys.length >= ENROLL_BATCH_LIMIT;

    return (
        <Table>
            <TableHeader>
                <TableRow className="hover:bg-transparent">
                    <TableHead className="w-6">
                        <Checkbox
                            aria-label={ENROLL_TEXT.selectAll}
                            checked={filter.isAllSelected}
                            disabled={!filter.visible.some(canEnroll)}
                            onCheckedChange={filter.toggleAll}
                        />
                    </TableHead>
                    {Object.values(COLUMNS).map(title => (
                        <TableHead key={title}>{title}</TableHead>
                    ))}
                    <TableHead />
                </TableRow>
            </TableHeader>
            <TableBody>
                {filter.visible.map(person => {
                    const isSelected = filter.selectedKeys.includes(person.key);
                    return (
                        <PersonRow
                            key={person.key}
                            person={person}
                            lists={lists}
                            employeesLoaded={employeesLoaded}
                            isSelected={isSelected}
                            canSelect={isSelected || !isFull}
                            onSelect={() => filter.toggle(person.key)}
                            actions={actions}
                        />
                    );
                })}
            </TableBody>
        </Table>
    );
};
