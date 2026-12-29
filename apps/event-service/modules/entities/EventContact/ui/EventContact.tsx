import { FC } from 'react';
import { FieldCombobox } from '@workspace/april-ui/fields';
import { useContactField } from '../lib/use-contact-field';
import { EV_CONTACT_TYPE } from '../type/event-contact-type';
import type { ContactsStatus } from '../type/state-contact-type';
import { ContactActions } from './ContactActions';
import { ContactCreateDialog } from './ContactCreateDialog';
import { ContactEditDialog } from './ContactEditDialog';

interface EventContactProps {
    type: EV_CONTACT_TYPE;
}

const LABEL: Record<EV_CONTACT_TYPE, string> = {
    [EV_CONTACT_TYPE.REPORT]: 'С кем велись переговоры',
    [EV_CONTACT_TYPE.PLAN]: 'Контакт',
};

/** Почему выбирать пока не из чего. */
const NO_CONTACTS: Record<ContactsStatus, string> = {
    loading: 'Загружаем контакты…',
    ready: 'Контактов пока нет',
    failed: 'Контакты не загрузились',
};

/** Контакт отчёта или плана: выбор с поиском, новый контакт и правка. */
export const EventContact: FC<EventContactProps> = ({ type }) => {
    const {
        fieldId,
        options,
        status,
        current,
        edited,
        isCreating,
        select,
        remove,
        openCreate,
        openEdit,
        closeEdit,
    } = useContactField(type);

    return (
        <>
            <div className="flex w-full min-w-0 items-end gap-1">
                <FieldCombobox
                    id={fieldId}
                    className="min-w-0 flex-1"
                    label={LABEL[type]}
                    options={options}
                    value={current ? String(current.ID) : undefined}
                    onChange={select}
                    placeholder={
                        options.length
                            ? 'Выберите контакт'
                            : NO_CONTACTS[status]
                    }
                    searchPlaceholder="Имя, должность или телефон…"
                    emptyText={
                        options.length
                            ? 'Контакт не найден'
                            : NO_CONTACTS[status]
                    }
                    createLabel="Создать контакт"
                    onCreate={openCreate}
                />
                {current && (
                    <ContactActions
                        type={type}
                        onEdit={openEdit}
                        onRemove={remove}
                    />
                )}
            </div>
            {isCreating && <ContactCreateDialog type={type} />}
            {edited && (
                <ContactEditDialog contact={edited} onClose={closeEdit} />
            )}
        </>
    );
};
