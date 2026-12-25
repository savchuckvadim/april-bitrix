'use client';

import { HintTooltip } from '@workspace/april-ui';
import { PERSON_TEXT as TEXT } from '../../../../consts/people.const';
import type { PeopleList, PeopleListCode, Person } from '../../../../model';
import { ListChip } from './ListChip';

interface PersonListsCellProps {
    person: Person;
    /** Списки одного вида: принадлежность или рассылки. */
    lists: readonly PeopleList[];
    onToggle: (code: PeopleListCode) => void;
}

/**
 * Списки человека чипами, сохраняются по клику. Списки ведутся по сотруднику
 * Битрикс24, поэтому у учётки без связи они выключены — с подсказкой почему.
 */
export const PersonListsCell = ({
    person,
    lists,
    onToggle,
}: PersonListsCellProps) => {
    const isLinked = person.bitrixUserId !== null;
    const chips = lists.map(list => (
        <ListChip
            key={list.code}
            list={list}
            isListed={person.lists.includes(list.code)}
            disabled={!isLinked}
            onToggle={() => onToggle(list.code)}
        />
    ));

    if (isLinked) {
        return <div className="flex max-w-80 flex-wrap gap-1">{chips}</div>;
    }
    return (
        <HintTooltip title={TEXT.linkFirst}>
            <div
                tabIndex={0}
                aria-label={TEXT.linkFirst}
                role="group"
                className="flex max-w-80 cursor-not-allowed flex-wrap gap-1"
            >
                {chips}
            </div>
        </HintTooltip>
    );
};
