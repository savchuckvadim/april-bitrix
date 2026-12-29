import { FC } from 'react';
import { useContactCreate } from '../lib/use-contact-create';
import { EV_CONTACT_PROP, EV_CONTACT_TYPE } from '../type/event-contact-type';
import { ContactDialog } from './ContactDialog';
import { ContactInput } from './ContactInput';

const FIELDS = [
    {
        prop: EV_CONTACT_PROP.NAME,
        label: 'ФИО',
        type: 'text',
        placeholder: 'Иван Петров',
        isRequired: true,
    },
    {
        prop: EV_CONTACT_PROP.POST,
        label: 'Должность',
        type: 'text',
        placeholder: 'Главный бухгалтер',
        isRequired: false,
    },
    {
        prop: EV_CONTACT_PROP.PHONE,
        label: 'Телефон',
        type: 'tel',
        // Без пробелов и скобок: с ними номер не пройдёт проверку.
        placeholder: '+79001234567',
        isRequired: true,
    },
    {
        prop: EV_CONTACT_PROP.EMAIL,
        label: 'E-mail',
        type: 'email',
        placeholder: 'ivan@example.com',
        isRequired: true,
    },
] as const;

const DESCRIPTION: Record<EV_CONTACT_TYPE, string> = {
    [EV_CONTACT_TYPE.REPORT]:
        'С кем велись переговоры. Контакт сохранится в компании и встанет в отчёт.',
    [EV_CONTACT_TYPE.PLAN]:
        'С кем планируются переговоры. Контакт сохранится в компании и встанет в план.',
};

/** Новый контакт, не уходя из формы. */
export const ContactCreateDialog: FC<{ type: EV_CONTACT_TYPE }> = ({
    type,
}) => {
    const {
        contact,
        errors,
        saveError,
        isSaving,
        changeProp,
        clearError,
        save,
        cancel,
    } = useContactCreate(type);

    return (
        <ContactDialog
            title="Новый контакт"
            description={DESCRIPTION[type]}
            error={saveError}
            isSaving={isSaving}
            onSave={save}
            onClose={cancel}
        >
            {FIELDS.map(({ prop, ...field }) => (
                <ContactInput
                    key={prop}
                    {...field}
                    id={`contact-new-${prop}`}
                    value={contact[prop]}
                    error={errors[prop]}
                    readOnly={isSaving}
                    onFocus={() => clearError(prop)}
                    onChange={value => {
                        clearError(prop);
                        changeProp(prop, value);
                    }}
                />
            ))}
        </ContactDialog>
    );
};
