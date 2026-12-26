'use client';

import { START_TEXT as TEXT } from '../../../consts/start.const';
import type { StartFormState } from '../../../lib/hooks/use-start-form';
import { StartTextInput } from './StartTextInput';

/** Новая организация: название и email, если он у неё свой. */
export const NewClientFields = ({ state }: { state: StartFormState }) => (
    <>
        <StartTextInput state={state} name="name" label={TEXT.name} />
        <StartTextInput
            state={state}
            name="email"
            label={TEXT.email}
            hint={
                state.form.withOwner
                    ? `${TEXT.emailFromOwner} ${TEXT.emailHint}`
                    : TEXT.emailHint
            }
        />
    </>
);
