'use client';

import { SwitchField } from '@workspace/april-ui/fields';
import { START_OWNER_TEXT as TEXT } from '../../../consts/start.const';
import type { StartFormState } from '../../../lib/hooks/use-start-form';
import { StartOwnerFields } from './StartOwnerFields';

interface StartOwnerBlockProps {
    state: StartFormState;
    portalId: number | null;
}

/** Владелец кабинета — сразу или позже: выключено — полей нет. */
export const StartOwnerBlock = ({ state, portalId }: StartOwnerBlockProps) => (
    <>
        <SwitchField
            id="connect-with-owner"
            label={TEXT.toggle}
            hint={TEXT.toggleHint}
            checked={state.form.withOwner}
            onChange={state.setWithOwner}
            className="max-w-2xl"
        />
        {state.form.withOwner && (
            <StartOwnerFields state={state} portalId={portalId} />
        )}
    </>
);
