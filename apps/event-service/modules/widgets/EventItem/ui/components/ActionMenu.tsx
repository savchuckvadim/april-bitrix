import { FC } from 'react';
import { AButton } from '@workspace/april-ui';
import { ServiceSignalLink } from '@/modules/features/ServiceSiganal';

interface ActionMenuProps {
    cancel: () => void;
    send: () => void;
}

const ActionMenu: FC<ActionMenuProps> = ({ cancel, send }) => (
    <div className="w-full md:w-44">
        <div className="flex flex-col gap-2">
            <AButton
                title="отправить"
                align="center"
                color="blue"
                size="medium"
                clickHendler={send}
                isActive
            />
            <AButton
                title="отмена"
                align="center"
                color="grey"
                size="medium"
                clickHendler={cancel}
                isActive
            />
            <ServiceSignalLink />
        </div>
    </div>
);

export default ActionMenu;
