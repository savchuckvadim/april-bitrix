'use client';

import { AButton } from '@workspace/april-ui';
import { ENROLL_TEXT as TEXT } from '../../../../consts/enroll.const';

interface EnrollFooterProps {
    submitTitle: string;
    canSubmit: boolean;
    isBusy: boolean;
    onSubmit: () => void;
    onClose: () => void;
}

/** «Отмена» и «Завести». */
export const EnrollFooter = ({
    submitTitle,
    canSubmit,
    isBusy,
    onSubmit,
    onClose,
}: EnrollFooterProps) => (
    <>
        <AButton
            title={TEXT.cancel}
            size="small"
            color="grey"
            isActive={!isBusy}
            clickHendler={onClose}
        />
        <AButton
            title={isBusy ? TEXT.submitting : submitTitle}
            size="small"
            isActive={canSubmit && !isBusy}
            clickHendler={onSubmit}
        />
    </>
);
