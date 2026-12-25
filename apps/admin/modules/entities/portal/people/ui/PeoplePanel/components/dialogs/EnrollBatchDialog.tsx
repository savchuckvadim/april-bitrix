'use client';

import { ENROLL_TEXT as TEXT } from '../../../../consts/enroll.const';
import { useEnrollForm } from '../../../../lib/hooks/use-enroll-form';
import { batchProblem, isBatchReady } from '../../../../lib/view/enroll.view';
import type { EnrollOutcome, Person } from '../../../../model';
import { EnrollBatchRow } from './EnrollBatchRow';
import { EnrollFooter } from './EnrollFooter';
import { EnrollOptions } from './EnrollOptions';
import { PeopleDialogFrame } from './PeopleDialogFrame';

interface EnrollBatchDialogProps {
    portalId: number;
    people: Person[];
    onClose: () => void;
    onDone: (outcomes: EnrollOutcome[]) => void;
}

/** «Завести выбранных»: список с почтами, роль и письмо — общие. */
export const EnrollBatchDialog = ({
    portalId,
    people,
    onClose,
    onDone,
}: EnrollBatchDialogProps) => {
    const form = useEnrollForm(portalId, people, onDone);

    return (
        <PeopleDialogFrame
            title={TEXT.batchTitle(form.drafts.length)}
            description={TEXT.batchHint}
            size="md"
            isBusy={form.isBusy}
            onClose={onClose}
            footer={
                <EnrollFooter
                    submitTitle={TEXT.submit}
                    canSubmit={isBatchReady(form.drafts)}
                    isBusy={form.isBusy}
                    onSubmit={form.submit}
                    onClose={onClose}
                />
            }
        >
            <EnrollOptions form={form} />
            <ul className="flex flex-col gap-2">
                {form.drafts.map(draft => (
                    <EnrollBatchRow
                        key={draft.key}
                        draft={draft}
                        problem={batchProblem(draft, form.drafts)}
                        disabled={form.isBusy}
                        onEmail={email => form.change(draft.key, { email })}
                        onRemove={() => form.remove(draft.key)}
                    />
                ))}
            </ul>
            {form.error && (
                <p role="alert" className="text-sm text-destructive">
                    {form.error}
                </p>
            )}
        </PeopleDialogFrame>
    );
};
