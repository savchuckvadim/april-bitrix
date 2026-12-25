/** Тело `POST admin/cabinet/connections`: существующая организация или новая. */
export interface StartConnectionPayload {
    /** В любом виде: домен или адрес портала — сервер приведёт сам. */
    domain: string;
    clientId?: number;
    clientName?: string;
    clientEmail?: string;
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
}

/** Откуда берётся организация в форме «Новое подключение». */
export const START_CLIENT_MODES = ['new', 'existing'] as const;
export type StartClientMode = (typeof START_CLIENT_MODES)[number];

/** Поля формы, рядом с которыми показывается ошибка. */
export type StartField = 'client' | 'name' | 'email' | 'domain';

export interface StartForm {
    mode: StartClientMode;
    /** Выбранная организация; не выбрана — `null`. */
    clientId: number | null;
    name: string;
    email: string;
    domain: string;
}

export type StartFormErrors = Partial<Record<StartField, string>>;
