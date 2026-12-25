'use client';

import { AButton, AInput } from '@workspace/april-ui';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { START_TEXT as TEXT } from '../../../consts/connect.const';
import { useStartForm } from '../../../lib/hooks/use-start-form';
import { StartClientFields } from './StartClientFields';

interface StartConnectionFormProps {
    /** Организация, с которой пришли: уже выбрана. */
    clientId: number | null;
}

/** Организация и адрес портала — одной отправкой; дальше открывается мастер. */
export const StartConnectionForm = ({ clientId }: StartConnectionFormProps) => {
    const state = useStartForm(clientId);
    const { form, errors, formError, change, submit, isBusy } = state;

    return (
        <div className="flex flex-col gap-4">
            <SectionCard title={TEXT.clientTitle}>
                <StartClientFields state={state} />
            </SectionCard>
            <SectionCard title={TEXT.portalTitle}>
                <div className="flex max-w-md flex-col gap-1.5">
                    <AInput<'domain'>
                        label={TEXT.domain}
                        errorMessage={errors.domain ?? null}
                        nameForHandler="domain"
                        value={form.domain}
                        autoComplete="off"
                        handleChange={(_name, domain) =>
                            change({ domain }, 'domain')
                        }
                        handleOnFocus={() => undefined}
                    />
                    <p className="text-xs text-muted-foreground">
                        {TEXT.domainHint}
                    </p>
                </div>
            </SectionCard>
            {formError && (
                <p className="text-sm text-destructive">{formError}</p>
            )}
            <div className="w-56">
                <AButton
                    title={isBusy ? TEXT.submitting : TEXT.submit}
                    isActive={!isBusy}
                    clickHendler={submit}
                />
            </div>
        </div>
    );
};
