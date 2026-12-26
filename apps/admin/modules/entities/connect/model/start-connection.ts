/** Владелец кабинета, которого заводят вместе с подключением. */
export interface StartOwnerPayload {
    email: string;
    firstName: string;
    lastName: string;
    bitrixUserId?: string;
}

/** Тело `POST admin/cabinet/connections`: существующая организация или новая. */
export interface StartConnectionPayload {
    /** В любом виде: домен или адрес портала — сервер приведёт сам. */
    domain: string;
    clientId?: number;
    clientName?: string;
    clientEmail?: string;
    /** Не передан — владельца не заводим. */
    owner?: StartOwnerPayload;
}

/** Ссылка владельцу; письмо с ней сервер отправляет сам. */
export interface StartedOwnerLink {
    /**
     * password — задать пароль, этим подтвердится и почта;
     * confirm — только подтвердить почту.
     */
    kind: 'password' | 'confirm';
    url: string;
    expiresAt: string;
    emailSent: boolean;
}

export interface StartedConnectionOwner {
    membershipId: string;
    name: string;
    email: string;
    /** false — этот человек уже был владельцем. */
    created: boolean;
    emailVerified: boolean;
    /** null — подтверждать нечего или владелец уже был. */
    link: StartedOwnerLink | null;
}

export interface StartConnectionResult {
    portalId: number;
    domain: string;
    clientId: number;
    clientName: string;
    /** false — взята уже заведённая организация. */
    createdClient: boolean;
    /** false — портал с таким доменом уже был. */
    createdPortal: boolean;
    /** null — владельца не просили; сервер до обновления поле не присылает. */
    owner?: StartedConnectionOwner | null;
}

/** Портал, который уже заведён: домен известен, в форме его не вводят. */
export interface StartKnownPortal {
    portalId: number;
    domain: string;
}

/** Откуда берётся организация в форме подключения. */
export const START_CLIENT_MODES = ['new', 'existing'] as const;
export type StartClientMode = (typeof START_CLIENT_MODES)[number];

/** Так список сотрудников портала обозначает «никто». */
export const NO_EMPLOYEE = 0;

/** Поля, которые вводят текстом. */
export type StartTextField =
    | 'name'
    | 'email'
    | 'domain'
    | 'ownerEmail'
    | 'ownerLastName'
    | 'ownerFirstName';

/** Поля формы, рядом с которыми показывается ошибка. */
export type StartField = StartTextField | 'client' | 'ownerEmployee';

export interface StartForm extends Record<StartTextField, string> {
    mode: StartClientMode;
    /** Выбранная организация; не выбрана — `null`. */
    clientId: number | null;
    /** «Завести владельца сейчас». */
    withOwner: boolean;
    /** Сотрудник Битрикс24, связанный с владельцем; `NO_EMPLOYEE` — никто. */
    ownerEmployee: number;
}

export type StartFormErrors = Partial<Record<StartField, string>>;
