'use client';

import { AButton } from '@workspace/april-ui';
import { START_OWNER_TEXT, START_TEXT as TEXT } from '../../consts/start.const';
import { useStartForm } from '../../lib/hooks/use-start-form';
import { initialStartForm, submitTitle } from '../../lib/start-form';
import type { StartConnectionResult, StartKnownPortal } from '../../model';
import { StartClientFields } from './components/StartClientFields';
import { StartFormBlock } from './components/StartFormBlock';
import { StartOwnerBlock } from './components/StartOwnerBlock';
import { StartPortalField } from './components/StartPortalField';

interface StartConnectionFormProps {
    /** Организация, с которой пришли: уже выбрана; нет — `null`. */
    clientId: number | null;
    /** Портал уже заведён: его домен не вводят; нет — `null`. */
    portal: StartKnownPortal | null;
    /** Заведено: итог показывает тот, кто открыл форму. */
    onStarted: (result: StartConnectionResult) => void;
}

/**
 * Организация, портал и владелец — одной отправкой. Одна и та же форма у
 * нового подключения и у заведённого портала без организации.
 */
export const StartConnectionForm = ({
    clientId,
    portal,
    onStarted,
}: StartConnectionFormProps) => {
    const state = useStartForm(
        initialStartForm(clientId, portal?.domain),
        onStarted,
    );
    const { form, formError, submit, isBusy } = state;
    const isKnownPortal = portal !== null;

    return (
        <div className="flex flex-col gap-4">
            <StartFormBlock title={TEXT.clientTitle}>
                <StartClientFields state={state} />
            </StartFormBlock>
            <StartFormBlock title={TEXT.portalTitle}>
                <StartPortalField state={state} isKnown={isKnownPortal} />
            </StartFormBlock>
            <StartFormBlock title={START_OWNER_TEXT.title}>
                <StartOwnerBlock
                    state={state}
                    portalId={portal?.portalId ?? null}
                />
            </StartFormBlock>
            {formError && (
                <p className="text-sm text-destructive">{formError}</p>
            )}
            <div className="w-56">
                <AButton
                    title={
                        isBusy
                            ? TEXT.submitting
                            : submitTitle(form.mode, isKnownPortal)
                    }
                    isActive={!isBusy}
                    clickHendler={submit}
                />
            </div>
        </div>
    );
};
