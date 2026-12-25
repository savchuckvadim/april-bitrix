'use client';

import { MoreHorizontal } from 'lucide-react';
import { AButton } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@workspace/ui/components/dropdown-menu';
import { PERSON_TEXT } from '../../../../consts/people.const';
import { PERSON_ACTION_TITLE } from '../../../../consts/person-actions.const';
import {
    isDangerAction,
    personActions,
} from '../../../../lib/view/person-actions.view';
import { personName } from '../../../../lib/view/person.view';
import type { Person, PersonAction } from '../../../../model';

interface PersonActionsCellProps {
    person: Person;
    disabled: boolean;
    onAction: (action: PersonAction) => void;
}

/**
 * Действия строки: то, чего она ждёт, — кнопками, остальное — в меню. Меню
 * не модальное: из него открываются окна, а модальное заблокировало бы их.
 */
export const PersonActionsCell = ({
    person,
    disabled,
    onAction,
}: PersonActionsCellProps) => {
    const { buttons, menu } = personActions(person);

    return (
        <div className="flex items-center justify-end gap-1">
            {buttons.map(action => (
                <AButton
                    key={action}
                    title={PERSON_ACTION_TITLE[action]}
                    size="xsmall"
                    color={isDangerAction(action) ? 'danger' : 'april'}
                    isActive={!disabled}
                    clickHendler={() => onAction(action)}
                />
            ))}
            {menu.length > 0 && (
                <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            disabled={disabled}
                            aria-label={PERSON_TEXT.actionsLabel(
                                personName(person),
                            )}
                        >
                            <MoreHorizontal aria-hidden className="size-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {menu.map(action => (
                            <DropdownMenuItem
                                key={action}
                                variant={
                                    isDangerAction(action)
                                        ? 'destructive'
                                        : 'default'
                                }
                                onSelect={() => onAction(action)}
                            >
                                {PERSON_ACTION_TITLE[action]}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </div>
    );
};
