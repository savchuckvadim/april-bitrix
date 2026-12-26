'use client';

import { START_TEXT as TEXT } from '../../../consts/start.const';
import type { StartFormState } from '../../../lib/hooks/use-start-form';
import { StartTextInput } from './StartTextInput';

interface StartPortalFieldProps {
    state: StartFormState;
    /** Портал уже заведён: домен показан, а не вводится. */
    isKnown: boolean;
}

/** Адрес портала: вписать или, если портал заведён, просто показать. */
export const StartPortalField = ({ state, isKnown }: StartPortalFieldProps) => {
    const { form, errors } = state;

    if (!isKnown) {
        return (
            <div className="max-w-md">
                <StartTextInput
                    state={state}
                    name="domain"
                    label={TEXT.domain}
                    hint={TEXT.domainHint}
                />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">{form.domain}</p>
            {errors.domain ? (
                <p className="text-sm text-destructive">{errors.domain}</p>
            ) : (
                <p className="text-xs text-muted-foreground">
                    {TEXT.knownPortalHint}
                </p>
            )}
        </div>
    );
};
