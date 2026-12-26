import { MAIL_DEFAULT_PORT, MAIL_FIELD_ERRORS } from '../../consts/mail-settings.const';
import type {
    MailForm,
    MailFormErrors,
    MailPasswordRule,
    MailSettingsStatus,
    MailSettingsUpdate,
} from '../../model';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Имя хоста: без схемы, порта, пути и пробелов. */
const HOST = /^[^\s/:@]+$/;

export const isEmail = (value: string): boolean => EMAIL.test(value.trim());

/** Форма из того, что действует сейчас; пароль всегда пустой. */
export const mailFormFromStatus = (status: MailSettingsStatus): MailForm => {
    const login = status.login ?? '';
    const from = status.from ?? '';
    return {
        host: status.host ?? '',
        port: String(status.port ?? MAIL_DEFAULT_PORT),
        login,
        password: '',
        from: from === login ? '' : from,
    };
};

/** Нужен ли пароль: сохранённый годится только для того же сервера и ящика. */
export const mailPasswordRule = (
    form: MailForm,
    status: MailSettingsStatus,
): MailPasswordRule => {
    if (status.source !== 'admin' || !status.passwordSet) return 'needed';
    const same =
        form.host.trim().toLowerCase() === (status.host ?? '').toLowerCase() &&
        form.login.trim() === (status.login ?? '');
    return same ? 'keep' : 'again';
};

export const isMailPasswordMissing = (form: MailForm, status: MailSettingsStatus): boolean =>
    form.password === '' && mailPasswordRule(form, status) !== 'keep';

export const validateMailForm = (form: MailForm): MailFormErrors => {
    const errors: MailFormErrors = {};
    const port = form.port.trim();
    if (!HOST.test(form.host.trim())) errors.host = MAIL_FIELD_ERRORS.host;
    if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
        errors.port = MAIL_FIELD_ERRORS.port;
    }
    if (!isEmail(form.login)) errors.login = MAIL_FIELD_ERRORS.login;
    if (form.from.trim() && !isEmail(form.from)) errors.from = MAIL_FIELD_ERRORS.from;
    return errors;
};

/** Тело PUT: пустые пароль и отправитель уходят как `null`. */
export const mailPayload = (form: MailForm): MailSettingsUpdate => ({
    host: form.host.trim(),
    port: Number(form.port.trim()),
    login: form.login.trim(),
    password: form.password || null,
    from: form.from.trim() || null,
});

/** Есть правки, которых ещё нет на сервере. */
export const isMailFormDirty = (form: MailForm, status: MailSettingsStatus): boolean => {
    const saved = mailFormFromStatus(status);
    return (Object.keys(saved) as Array<keyof MailForm>).some((key) => form[key] !== saved[key]);
};
