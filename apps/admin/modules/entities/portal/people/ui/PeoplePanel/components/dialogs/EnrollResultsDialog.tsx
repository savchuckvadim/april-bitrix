'use client';

import { AButton } from '@workspace/april-ui';
import { ENROLL_RESULT_TEXT as TEXT } from '../../../../consts/enroll.const';
import { outcomesSummary } from '../../../../lib/view/enroll-results.view';
import type { EnrollOutcome } from '../../../../model';
import { EnrollResultRow } from './EnrollResultRow';
import { PeopleDialogFrame } from './PeopleDialogFrame';

interface EnrollResultsDialogProps {
    outcomes: readonly EnrollOutcome[];
    onClose: () => void;
}

/** Кого завели, у кого ошибка и какая, ссылки по каждому. */
export const EnrollResultsDialog = ({
    outcomes,
    onClose,
}: EnrollResultsDialogProps) => (
    <PeopleDialogFrame
        title={TEXT.title}
        description={outcomesSummary(outcomes)}
        size={outcomes.length > 1 ? 'md' : 'sm'}
        onClose={onClose}
        footer={
            <AButton
                title={TEXT.close}
                size="small"
                color="grey"
                clickHendler={onClose}
            />
        }
    >
        <ul className="flex flex-col gap-3">
            {outcomes.map(outcome => (
                <EnrollResultRow key={outcome.key} outcome={outcome} />
            ))}
        </ul>
    </PeopleDialogFrame>
);
