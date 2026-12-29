import { FC } from 'react';
import { Label } from '@workspace/ui/components/label';
import { Textarea } from '@workspace/ui/components/textarea';
import type { ContactDraft } from '../lib/contact-edit';
import { useContactEdit } from '../lib/use-contact-edit';
import type { PBXContactStateItem } from '../type/pbx-contact-type';
import { ContactDialog } from './ContactDialog';
import { ContactInput } from './ContactInput';
import { ContactTraits } from './ContactTraits';

interface ContactEditDialogProps {
    contact: PBXContactStateItem;
    onClose: () => void;
}

const getFieldId = (prop: keyof ContactDraft) => `contact-edit-${prop}`;

/** Правка контакта с сохранением в Битрикс. */
export const ContactEditDialog: FC<ContactEditDialogProps> = ({
    contact,
    onClose,
}) => {
    const { draft, errors, saveError, isSaving, change, save } = useContactEdit(
        contact,
        onClose,
    );

    const bind = (prop: keyof ContactDraft) => ({
        id: getFieldId(prop),
        value: draft[prop],
        error: errors[prop],
        readOnly: isSaving,
        onChange: (value: string) => change(prop, value),
    });

    return (
        <ContactDialog
            title="Изменить контакт"
            description="Изменения сохранятся в карточке контакта в Битриксе."
            error={saveError}
            isSaving={isSaving}
            onSave={save}
            onClose={onClose}
        >
            {/* Наша форма пишет ФИО целиком в имя, а в карточках Битрикса
                фамилия стоит отдельно: одной строкой она бы удвоилась. */}
            {contact.LAST_NAME ? (
                <div className="grid gap-3 sm:grid-cols-2">
                    <ContactInput label="Имя" {...bind('NAME')} />
                    <ContactInput label="Фамилия" {...bind('LAST_NAME')} />
                </div>
            ) : (
                <ContactInput label="ФИО" {...bind('NAME')} />
            )}
            <ContactInput label="Должность" {...bind('POST')} />
            <ContactInput label="Телефон" type="tel" {...bind('PHONE')} />
            <ContactInput label="E-mail" type="email" {...bind('EMAIL')} />
            <div className="space-y-1.5">
                <Label htmlFor={getFieldId('COMMENTS')}>Описание</Label>
                <Textarea
                    id={getFieldId('COMMENTS')}
                    value={draft.COMMENTS}
                    readOnly={isSaving}
                    onChange={event => change('COMMENTS', event.target.value)}
                    className="max-h-48 min-h-20"
                />
            </div>
            <ContactTraits fields={contact.fields} />
        </ContactDialog>
    );
};
