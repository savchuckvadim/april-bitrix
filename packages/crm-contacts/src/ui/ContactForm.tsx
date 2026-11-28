'use client';

import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { Textarea } from '@workspace/ui/components/textarea';
import type { ContactDraft, ContactTraitField } from '../model';
import { useContactForm } from '../hooks/use-contact-form';
import { ContactFormField } from './ContactFormField';
import { ContactTraitSelect } from './ContactTraitSelect';
import { MultiValueInput } from './MultiValueInput';

export interface ContactFormProps {
    mode: 'create' | 'edit';
    /** Начальные значения: пустая форма или контакт. */
    initial: ContactDraft;
    traitFields?: ContactTraitField[];
    /** Идёт сохранение: поля и кнопки заблокированы. */
    saving?: boolean;
    /** Ошибка сохранения от портала. */
    error?: string | null;
    onSubmit: (draft: ContactDraft) => void;
    onCancel: () => void;
}

/**
 * Форма контакта: создание и правка. ФИО, должность, несколько телефонов и
 * почт, комментарий и признаки. Создание требует имя (или фамилию) и телефон.
 */
export const ContactForm = ({
    mode,
    initial,
    traitFields = [],
    saving,
    error,
    onSubmit,
    onCancel,
}: ContactFormProps) => {
    const form = useContactForm({ mode, initial, onSubmit });

    return (
        <form
            noValidate
            className="flex min-h-0 flex-col gap-4"
            onSubmit={form.handleSubmit}
        >
            <div className="grid gap-3 sm:grid-cols-3">
                <ContactFormField id="contact-last-name" label="Фамилия" error={form.errors.name}>
                    <Input
                        id="contact-last-name"
                        value={form.draft.lastName}
                        disabled={saving}
                        aria-invalid={form.errors.name ? true : undefined}
                        onChange={event => form.setText('lastName', event.target.value)}
                    />
                </ContactFormField>
                <ContactFormField id="contact-name" label="Имя">
                    <Input
                        id="contact-name"
                        value={form.draft.name}
                        disabled={saving}
                        aria-invalid={form.errors.name ? true : undefined}
                        onChange={event => form.setText('name', event.target.value)}
                    />
                </ContactFormField>
                <ContactFormField id="contact-second-name" label="Отчество">
                    <Input
                        id="contact-second-name"
                        value={form.draft.secondName}
                        disabled={saving}
                        onChange={event => form.setText('secondName', event.target.value)}
                    />
                </ContactFormField>
            </div>

            <ContactFormField id="contact-post" label="Должность">
                <Input
                    id="contact-post"
                    value={form.draft.post}
                    disabled={saving}
                    onChange={event => form.setText('post', event.target.value)}
                />
            </ContactFormField>

            <div className="grid gap-3 sm:grid-cols-2">
                <MultiValueInput
                    id="contact-phone"
                    kind="phone"
                    label={mode === 'create' ? 'Телефоны (нужен хотя бы один)' : 'Телефоны'}
                    values={form.draft.phones}
                    error={form.errors.phones}
                    showErrors={form.showErrors}
                    disabled={saving}
                    onChange={form.setPhones}
                />
                <MultiValueInput
                    id="contact-email"
                    kind="email"
                    label="Почта"
                    values={form.draft.emails}
                    error={form.errors.emails}
                    showErrors={form.showErrors}
                    disabled={saving}
                    onChange={form.setEmails}
                />
            </div>

            <ContactFormField id="contact-comments" label="Комментарий">
                <Textarea
                    id="contact-comments"
                    rows={3}
                    value={form.draft.comments}
                    disabled={saving}
                    onChange={event => form.setText('comments', event.target.value)}
                />
            </ContactFormField>

            {traitFields.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                    {traitFields.map(field => (
                        <ContactTraitSelect
                            key={field.code}
                            field={field}
                            value={form.draft.traits[field.code]}
                            disabled={saving}
                            onChange={optionCode => form.setTrait(field.code, optionCode)}
                        />
                    ))}
                </div>
            ) : null}

            {error ? (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            ) : null}

            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" disabled={saving} onClick={onCancel}>
                    Отмена
                </Button>
                <Button type="submit" disabled={saving}>
                    {saving ? 'Сохраняю…' : mode === 'create' ? 'Создать контакт' : 'Сохранить'}
                </Button>
            </div>
        </form>
    );
};
