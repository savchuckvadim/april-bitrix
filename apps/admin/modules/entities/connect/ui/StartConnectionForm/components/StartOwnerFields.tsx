'use client';

import { START_OWNER_TEXT as TEXT } from '../../../consts/start.const';
import type { StartFormState } from '../../../lib/hooks/use-start-form';
import { StartOwnerEmployee } from './StartOwnerEmployee';
import { StartTextInput } from './StartTextInput';

interface StartOwnerFieldsProps {
    state: StartFormState;
    /** Портал уже заведён — можно выбрать и сотрудника; нет — `null`. */
    portalId: number | null;
}

/**
 * Данные владельца: email, фамилия, имя и сотрудник Битрикс24. Общие для
 * формы подключения и шага «Владелец».
 */
export const StartOwnerFields = ({
    state,
    portalId,
}: StartOwnerFieldsProps) => (
    <div className="flex flex-col gap-3">
        <div className="grid max-w-2xl gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
                <StartTextInput
                    state={state}
                    name="ownerEmail"
                    label={TEXT.email}
                />
            </div>
            <StartTextInput
                state={state}
                name="ownerLastName"
                label={TEXT.lastName}
            />
            <StartTextInput
                state={state}
                name="ownerFirstName"
                label={TEXT.firstName}
            />
            {portalId !== null && (
                <StartOwnerEmployee portalId={portalId} state={state} />
            )}
        </div>
        <p className="text-xs text-muted-foreground">{TEXT.letterHint}</p>
    </div>
);
