'use client';

import { AInput } from '@workspace/april-ui';
import { START_TEXT as TEXT } from '../../../consts/connect.const';
import type { StartFormState } from '../../../lib/hooks/use-start-form';

type Field = 'name' | 'email';

/** Новая организация: название и email. */
export const NewClientFields = ({ state }: { state: StartFormState }) => {
    const { form, errors, change } = state;

    const field = (name: Field, label: string) => (
        <AInput<Field>
            label={label}
            errorMessage={errors[name] ?? null}
            nameForHandler={name}
            value={form[name]}
            autoComplete="off"
            handleChange={(_name, value) =>
                change(
                    name === 'name' ? { name: value } : { email: value },
                    name,
                )
            }
            handleOnFocus={() => undefined}
        />
    );

    return (
        <>
            {field('name', TEXT.name)}
            <div className="flex flex-col gap-1.5">
                {field('email', TEXT.email)}
                <p className="text-xs text-muted-foreground">
                    {TEXT.emailHint}
                </p>
            </div>
        </>
    );
};
