'use client';

import { AInput } from '@workspace/april-ui';
import type { StartFormState } from '../../../lib/hooks/use-start-form';
import type { StartTextField } from '../../../model';

interface StartTextInputProps {
    state: StartFormState;
    name: StartTextField;
    label: string;
    hint?: string;
}

/** Текстовое поле формы: значение, ошибка и подсказка под ним. */
export const StartTextInput = ({
    state,
    name,
    label,
    hint,
}: StartTextInputProps) => (
    <div className="flex flex-col gap-1.5">
        <AInput<StartTextField>
            label={label}
            errorMessage={state.errors[name] ?? null}
            nameForHandler={name}
            value={state.form[name]}
            autoComplete="off"
            handleChange={state.changeText}
            handleOnFocus={() => undefined}
        />
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
);
