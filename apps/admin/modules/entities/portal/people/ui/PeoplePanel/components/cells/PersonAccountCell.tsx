import { TONE_TEXT } from '@workspace/april-ui/tones';
import { cn } from '@workspace/ui/lib/utils';
import { PERSON_TEXT as TEXT } from '../../../../consts/people.const';
import { accountNotes } from '../../../../lib/view/person.view';
import type { PersonMember } from '../../../../model';
import { EmptyCell } from './EmptyCell';

interface PersonAccountCellProps {
    /** null — учётки нет. */
    member: PersonMember | null;
}

/** Учётка: почта, подтверждена ли она и задан ли пароль. */
export const PersonAccountCell = ({ member }: PersonAccountCellProps) => {
    if (!member) return <EmptyCell />;

    return (
        <div>
            <div>{member.email ?? TEXT.noEmail}</div>
            {accountNotes(member).map(note => (
                <div
                    key={note.label}
                    className={cn('text-xs', TONE_TEXT[note.tone])}
                >
                    {note.label}
                </div>
            ))}
        </div>
    );
};
