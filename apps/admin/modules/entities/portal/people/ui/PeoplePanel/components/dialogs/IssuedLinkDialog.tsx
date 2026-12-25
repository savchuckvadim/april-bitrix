'use client';

import { AButton } from '@workspace/april-ui';
import { ISSUED_LINK_TEXT as TEXT } from '../../../../consts/enroll.const';
import type { IssuedLinkView } from '../../../../model';
import { IssuedLinkBox } from './IssuedLinkBox';
import { PeopleDialogFrame } from './PeopleDialogFrame';

interface IssuedLinkDialogProps {
    /** Чья ссылка. */
    name: string;
    link: IssuedLinkView;
    onClose: () => void;
}

/** Ссылка из действия строки: Telegram, подтверждение почты, пароль. */
export const IssuedLinkDialog = ({
    name,
    link,
    onClose,
}: IssuedLinkDialogProps) => (
    <PeopleDialogFrame
        title={link.title}
        description={name}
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
        <IssuedLinkBox link={link} />
    </PeopleDialogFrame>
);
