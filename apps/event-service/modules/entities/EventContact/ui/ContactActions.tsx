import { FC } from 'react';
import { Pencil, X } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { EV_CONTACT_TYPE } from '../type/event-contact-type';

interface ContactActionsProps {
    type: EV_CONTACT_TYPE;
    onEdit: () => void;
    onRemove: () => void;
}

const REMOVE_LABEL: Record<EV_CONTACT_TYPE, string> = {
    [EV_CONTACT_TYPE.REPORT]: 'Убрать контакт из отчёта',
    [EV_CONTACT_TYPE.PLAN]: 'Убрать контакт из плана',
};

/** Что можно сделать с выбранным контактом. */
export const ContactActions: FC<ContactActionsProps> = ({
    type,
    onEdit,
    onRemove,
}) => (
    <div className="mb-0.5 flex shrink-0 items-center gap-0.5">
        <IconAction
            icon={Pencil}
            label="Изменить контакт"
            size="md"
            onClick={onEdit}
        />
        <IconAction
            icon={X}
            label={REMOVE_LABEL[type]}
            hint="Сам контакт в Битриксе останется"
            size="md"
            onClick={onRemove}
        />
    </div>
);
