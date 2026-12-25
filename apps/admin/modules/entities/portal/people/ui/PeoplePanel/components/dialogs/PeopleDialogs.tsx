'use client';

import type { PeopleActions } from '../../../../lib/hooks/use-people-actions';
import type { EnrollOutcome, PeopleList } from '../../../../model';
import { EmployeeDialog } from './EmployeeDialog';
import { EnrollBatchDialog } from './EnrollBatchDialog';
import { EnrollDialog } from './EnrollDialog';
import { EnrollResultsDialog } from './EnrollResultsDialog';
import { IssuedLinkDialog } from './IssuedLinkDialog';
import { PersonConfirm } from './PersonConfirm';

interface PeopleDialogsProps {
    portalId: number;
    lists: readonly PeopleList[];
    actions: PeopleActions;
}

/** Открытое окно экрана; закрыто — ничего. */
export const PeopleDialogs = ({
    portalId,
    lists,
    actions,
}: PeopleDialogsProps) => {
    const { dialog, setDialog } = actions;
    if (!dialog) return null;

    const close = () => setDialog(null);
    const showResults = (outcomes: EnrollOutcome[]) =>
        setDialog({ kind: 'results', outcomes });

    switch (dialog.kind) {
        case 'enroll':
            return (
                <EnrollDialog
                    portalId={portalId}
                    person={dialog.person}
                    onClose={close}
                    onDone={showResults}
                />
            );
        case 'enrollBatch':
            return (
                <EnrollBatchDialog
                    portalId={portalId}
                    people={dialog.people}
                    onClose={close}
                    onDone={showResults}
                />
            );
        case 'results':
            return (
                <EnrollResultsDialog
                    outcomes={dialog.outcomes}
                    onClose={close}
                />
            );
        case 'employee':
            return (
                <EmployeeDialog
                    portalId={portalId}
                    person={dialog.person}
                    isSaving={actions.isBusy}
                    onSave={bitrixUserId =>
                        actions.linkEmployee(dialog.person, bitrixUserId)
                    }
                    onClose={close}
                />
            );
        case 'issued':
            return (
                <IssuedLinkDialog
                    name={dialog.name}
                    link={dialog.link}
                    onClose={close}
                />
            );
        case 'confirm':
            return (
                <PersonConfirm
                    action={dialog.action}
                    person={dialog.person}
                    lists={lists}
                    onConfirm={() =>
                        actions.confirm(dialog.action, dialog.person)
                    }
                    onClose={close}
                />
            );
    }
};
