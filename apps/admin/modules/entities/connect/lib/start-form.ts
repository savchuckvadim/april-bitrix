import { suggestOrganizationName } from '@/modules/entities/portal/cabinet/lib/view/organization-name';
import { emailProblem } from '@/modules/entities/portal/people/lib/view/enroll.view';
import { START_ERROR, START_TEXT } from '../consts/start.const';
import {
    NO_EMPLOYEE,
    type StartClientMode,
    type StartConnectionPayload,
    type StartForm,
    type StartFormErrors,
} from '../model';

/** Организация из адреса `?clientId=`; пусто или не число — `null`. */
export const parseClientIdParam = (value: string | null): number | null => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};

/**
 * Пустая форма. Пришли с организацией — она уже выбрана; портал заведён —
 * его домен вписан, а название новой организации предложено по домену.
 */
export const initialStartForm = (
    clientId: number | null,
    domain: string | null = null,
): StartForm => ({
    mode: clientId === null ? 'new' : 'existing',
    clientId,
    name: suggestOrganizationName(domain),
    email: '',
    domain: domain ?? '',
    withOwner: true,
    ownerEmail: '',
    ownerLastName: '',
    ownerFirstName: '',
    ownerEmployee: NO_EMPLOYEE,
});

const clientErrors = (form: StartForm): StartFormErrors => {
    if (form.mode === 'existing') {
        return form.clientId === null ? { client: START_ERROR.client } : {};
    }
    const errors: StartFormErrors = {};
    const email = form.email.trim();
    if (!form.name.trim()) errors.name = START_ERROR.name;
    if (email && !email.includes('@')) errors.email = START_ERROR.email;
    return errors;
};

/** Владельца сейчас не заводим — его поля не проверяются. */
const ownerErrors = (form: StartForm): StartFormErrors => {
    const errors: StartFormErrors = {};
    if (!form.withOwner) return errors;
    if (emailProblem(form.ownerEmail) !== null) {
        errors.ownerEmail = START_ERROR.ownerEmail;
    }
    if (!form.ownerLastName.trim()) {
        errors.ownerLastName = START_ERROR.ownerLastName;
    }
    if (!form.ownerFirstName.trim()) {
        errors.ownerFirstName = START_ERROR.ownerFirstName;
    }
    return errors;
};

/** Чего не хватает до отправки; остальное проверяет сервер. */
export const validateStartForm = (form: StartForm): StartFormErrors => ({
    ...clientErrors(form),
    ...(form.domain.trim() ? {} : { domain: START_ERROR.domain }),
    ...ownerErrors(form),
});

/** Данные только выбранного варианта организации. */
const clientPayload = (
    form: StartForm,
): Omit<StartConnectionPayload, 'domain' | 'owner'> => {
    if (form.mode === 'existing') {
        return form.clientId === null ? {} : { clientId: form.clientId };
    }
    const email = form.email.trim();
    return {
        clientName: form.name.trim(),
        ...(email ? { clientEmail: email } : {}),
    };
};

const ownerPayload = (
    form: StartForm,
): Pick<StartConnectionPayload, 'owner'> => {
    if (!form.withOwner) return {};
    return {
        owner: {
            email: form.ownerEmail.trim(),
            firstName: form.ownerFirstName.trim(),
            lastName: form.ownerLastName.trim(),
            ...(form.ownerEmployee === NO_EMPLOYEE
                ? {}
                : { bitrixUserId: String(form.ownerEmployee) }),
        },
    };
};

/** Тело запроса; владельца не заводим — о нём ни слова. */
export const startPayload = (form: StartForm): StartConnectionPayload => ({
    domain: form.domain.trim(),
    ...clientPayload(form),
    ...ownerPayload(form),
});

/** Подпись кнопки: у заведённого портала дело только в организации. */
export const submitTitle = (
    mode: StartClientMode,
    isKnownPortal: boolean,
): string => {
    if (!isKnownPortal) return START_TEXT.submit;
    return mode === 'new' ? START_TEXT.submitCreate : START_TEXT.submitAttach;
};

export interface ClientOption {
    value: string;
    label: string;
    hint?: string;
    keywords?: string[];
}

/** Организации для выбора; одинаковые названия различает номер в поиске. */
export const clientOptions = (
    clients: readonly { id: number; name: string; email?: string | null }[],
): ClientOption[] =>
    clients.map(({ id, name, email }) => ({
        value: String(id),
        label: name,
        ...(email ? { hint: email } : {}),
        keywords: [String(id)],
    }));
