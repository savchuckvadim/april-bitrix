import type { ContactDraft, ContactFormErrors } from '../model';

/**
 * Телефон без разделителей: пробелы, скобки, дефисы и точки к номеру
 * отношения не имеют, а номер в Битриксе после них сравнивается с номерами
 * других контактов.
 */
export const normalizePhone = (value: string): string =>
    value.replace(/[\s()\-.]/g, '');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[1-9]\d{1,14}$/;

export const isValidEmail = (value: string): boolean =>
    EMAIL_PATTERN.test(value.trim());

export const isValidPhone = (value: string): boolean =>
    PHONE_PATTERN.test(normalizePhone(value.trim()));

export interface ContactValidationRules {
    /** Телефон обязателен: так заводят контакт посреди разговора. */
    requirePhone: boolean;
}

/** Правила создания: имя или фамилия и хотя бы один телефон. */
export const CREATE_CONTACT_RULES: ContactValidationRules = {
    requirePhone: true,
};

/** Правила правки: обязателен только человек, телефон может быть пуст. */
export const EDIT_CONTACT_RULES: ContactValidationRules = {
    requirePhone: false,
};

const filled = (values: { value: string }[]): string[] =>
    values.map(item => item.value.trim()).filter(Boolean);

/**
 * Проверка формы. Пустая почта допустима, заполненная и некорректная считается
 * ошибкой: кривая хуже отсутствующей.
 */
export const validateContactDraft = (
    draft: ContactDraft,
    rules: ContactValidationRules,
): ContactFormErrors => {
    const phones = filled(draft.phones);
    const emails = filled(draft.emails);

    const name =
        draft.name.trim() || draft.lastName.trim()
            ? null
            : 'Напишите имя или фамилию контакта';

    let phoneError: string | null = null;
    if (!phones.length) {
        phoneError = rules.requirePhone ? 'Напишите телефон контакта' : null;
    } else if (!phones.every(isValidPhone)) {
        phoneError = 'Некорректный телефон';
    }

    const emailError = emails.every(isValidEmail) ? null : 'Некорректный email';

    return { name, phones: phoneError, emails: emailError };
};

export const hasFormErrors = (errors: ContactFormErrors): boolean =>
    Boolean(errors.name || errors.phones || errors.emails);
