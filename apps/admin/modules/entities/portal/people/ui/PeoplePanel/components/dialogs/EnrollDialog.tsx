'use client';

import { AInput } from '@workspace/april-ui';
import { ENROLL_TEXT as TEXT } from '../../../../consts/enroll.const';
import { useEnrollForm } from '../../../../lib/hooks/use-enroll-form';
import {
    draftErrors,
    isDraftReady,
    type DraftField,
} from '../../../../lib/view/enroll.view';
import type { EnrollOutcome, Person } from '../../../../model';
import { EnrollFooter } from './EnrollFooter';
import { EnrollOptions } from './EnrollOptions';
import { PeopleDialogFrame } from './PeopleDialogFrame';

/** Поля по порядку формы. */
const FIELDS: readonly DraftField[] = ['lastName', 'firstName', 'email'];

interface EnrollDialogProps {
    portalId: number;
    person: Person;
    onClose: () => void;
    onDone: (outcomes: EnrollOutcome[]) => void;
}

/**
 * «Завести» одного: ФИО и почта подставлены, их можно поправить. Тем же окном
 * возвращают снятый доступ — повторным заведением той же учётки.
 */
export const EnrollDialog = ({
    portalId,
    person,
    onClose,
    onDone,
}: EnrollDialogProps) => {
    const form = useEnrollForm(portalId, [person], onDone);
    const [draft] = form.drafts;
    if (!draft) return null;

    const errors = draftErrors(draft);
    const isRestore = person.status === 'revoked';

    return (
        <PeopleDialogFrame
            title={isRestore ? TEXT.restoreTitle : TEXT.title}
            description={isRestore ? TEXT.restoreHint : undefined}
            isBusy={form.isBusy}
            onClose={onClose}
            footer={
                <EnrollFooter
                    submitTitle={isRestore ? TEXT.restore : TEXT.submit}
                    canSubmit={isDraftReady(draft)}
                    isBusy={form.isBusy}
                    onSubmit={form.submit}
                    onClose={onClose}
                />
            }
        >
            {FIELDS.map(field => (
                <AInput<DraftField>
                    key={field}
                    label={TEXT[field]}
                    errorMessage={errors[field]}
                    nameForHandler={field}
                    value={draft[field]}
                    handleChange={(name, value) =>
                        form.change(draft.key, { [name]: value })
                    }
                    handleOnFocus={() => undefined}
                />
            ))}
            <EnrollOptions form={form} />
            {form.error && (
                <p role="alert" className="text-sm text-destructive">
                    {form.error}
                </p>
            )}
        </PeopleDialogFrame>
    );
};
