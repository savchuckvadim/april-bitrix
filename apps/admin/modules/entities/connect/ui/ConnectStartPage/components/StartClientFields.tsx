'use client';

import { MicroSegmented } from '@workspace/april-ui/fields';
import { START_TEXT as TEXT } from '../../../consts/connect.const';
import type { StartFormState } from '../../../lib/hooks/use-start-form';
import type { StartClientMode } from '../../../model';
import { ExistingClientField } from './ExistingClientField';
import { NewClientFields } from './NewClientFields';

const MODES: { value: StartClientMode; label: string }[] = [
    { value: 'new', label: TEXT.modeNew },
    { value: 'existing', label: TEXT.modeExisting },
];

/** Организация: новая (название и email) или уже заведённая. */
export const StartClientFields = ({ state }: { state: StartFormState }) => (
    <div className="flex max-w-md flex-col gap-4">
        <MicroSegmented
            options={MODES}
            value={state.form.mode}
            onChange={value =>
                state.setMode(value === 'existing' ? 'existing' : 'new')
            }
            ariaLabel={TEXT.modeLabel}
            className="self-start"
        />
        {state.form.mode === 'existing' ? (
            <ExistingClientField state={state} />
        ) : (
            <NewClientFields state={state} />
        )}
    </div>
);
