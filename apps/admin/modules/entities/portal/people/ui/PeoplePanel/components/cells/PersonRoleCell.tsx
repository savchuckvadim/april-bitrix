'use client';

import { HintTooltip } from '@workspace/april-ui';
import { MicroSelect } from '@workspace/april-ui/fields';
import { roleTitle } from '@/modules/entities/portal/cabinet/lib/view/cabinet-role';
import { PERSON_TEXT as TEXT } from '../../../../consts/people.const';
import { roleOptions } from '../../../../lib/view/person-actions.view';
import { personName } from '../../../../lib/view/person.view';
import type { Person } from '../../../../model';
import { EmptyCell } from './EmptyCell';

interface PersonRoleCellProps {
    person: Person;
    disabled: boolean;
    onChange: (role: string) => void;
}

/**
 * Роль: список — у действующей учётки. Владельцу роль здесь не меняют: права
 * уходят, когда владельцем делают другого.
 */
export const PersonRoleCell = ({
    person,
    disabled,
    onChange,
}: PersonRoleCellProps) => {
    const { member } = person;
    if (!member) return <EmptyCell />;

    if (member.role === 'owner' && person.status === 'active') {
        return (
            <HintTooltip title={TEXT.ownerRoleHint}>
                <span tabIndex={0} className="cursor-help font-medium">
                    {roleTitle(member.role)}
                </span>
            </HintTooltip>
        );
    }
    if (person.status !== 'active') {
        return (
            <span className="text-muted-foreground">
                {roleTitle(member.role)}
            </span>
        );
    }
    return (
        <MicroSelect
            value={member.role}
            options={roleOptions(member.role)}
            onChange={onChange}
            ariaLabel={TEXT.roleLabel(personName(person))}
            disabled={disabled}
            className="max-w-48 text-xs"
        />
    );
};
