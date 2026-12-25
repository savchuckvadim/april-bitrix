'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import { PERSON_TEXT } from '../../../consts/people.const';
import type { PeopleActions } from '../../../lib/hooks/use-people-actions';
import { canEnroll } from '../../../lib/view/person-actions.view';
import { listsOfKind } from '../../../lib/view/people-lists.view';
import { personName, personStatus } from '../../../lib/view/person.view';
import type { PeopleList, Person } from '../../../model';
import { PersonAccountCell } from './cells/PersonAccountCell';
import { PersonActionsCell } from './cells/PersonActionsCell';
import { PersonEmployeeCell } from './cells/PersonEmployeeCell';
import { PersonListsCell } from './cells/PersonListsCell';
import { PersonRoleCell } from './cells/PersonRoleCell';
import { PersonTelegramCell } from './cells/PersonTelegramCell';

interface PersonRowProps {
    person: Person;
    lists: readonly PeopleList[];
    employeesLoaded: boolean;
    isSelected: boolean;
    canSelect: boolean;
    onSelect: () => void;
    actions: PeopleActions;
}

/** Строка человека: ячейки по порядку колонок. */
export const PersonRow = ({
    person,
    lists,
    employeesLoaded,
    isSelected,
    canSelect,
    onSelect,
    actions,
}: PersonRowProps) => {
    const status = personStatus(person);

    return (
        <TableRow className="[&>td]:py-1.5 [&>td]:align-top">
            <TableCell>
                {canEnroll(person) && (
                    <Checkbox
                        aria-label={PERSON_TEXT.select(personName(person))}
                        checked={isSelected}
                        disabled={!canSelect}
                        onCheckedChange={onSelect}
                    />
                )}
            </TableCell>
            <TableCell className="whitespace-normal">
                <PersonEmployeeCell
                    person={person}
                    employeesLoaded={employeesLoaded}
                />
            </TableCell>
            <TableCell>
                <PersonAccountCell member={person.member} />
            </TableCell>
            <TableCell>
                <PersonRoleCell
                    person={person}
                    disabled={actions.isBusy}
                    onChange={role => actions.changeRole(person, role)}
                />
            </TableCell>
            <TableCell className="whitespace-normal">
                <PersonListsCell
                    person={person}
                    lists={listsOfKind(lists, 'part')}
                    onToggle={code => actions.toggleList(person, code)}
                />
            </TableCell>
            <TableCell className="whitespace-normal">
                <PersonListsCell
                    person={person}
                    lists={listsOfKind(lists, 'subscription')}
                    onToggle={code => actions.toggleList(person, code)}
                />
            </TableCell>
            <TableCell>
                <PersonTelegramCell telegram={person.telegram} />
            </TableCell>
            <TableCell>
                <ToneBadge tone={status.tone} variant="soft" size="sm">
                    {status.label}
                </ToneBadge>
            </TableCell>
            <TableCell>
                <PersonActionsCell
                    person={person}
                    disabled={actions.isBusy}
                    onAction={action => actions.run(action, person)}
                />
            </TableCell>
        </TableRow>
    );
};
