import { FC } from 'react';
import { AButton } from '@workspace/april-ui';
import { ServiceSignalLink } from '@/modules/features/ServiceSiganal';

interface ActionMenuProps {
    isSending: boolean;
    /** Почему отчёт не ушёл; пустая строка — всё в порядке. */
    message: string;
    cancel: () => void;
    send: () => void;
}

const ActionMenu: FC<ActionMenuProps> = ({
    isSending,
    message,
    cancel,
    send,
}) => (
    <div className="w-full md:w-44">
        <div className="flex flex-col gap-2" aria-busy={isSending}>
            <AButton
                title={isSending ? 'отправляем…' : 'отправить'}
                align="center"
                color="blue"
                size="medium"
                clickHendler={send}
                isActive={!isSending}
            />
            {message && (
                <p role="alert" className="text-sm text-destructive">
                    {message}
                </p>
            )}
            <AButton
                title="отмена"
                align="center"
                color="grey"
                size="medium"
                clickHendler={cancel}
                isActive={!isSending}
            />
            <ServiceSignalLink />
        </div>
    </div>
);

export default ActionMenu;
