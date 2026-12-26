/** Договор `admin/mail-settings` — типы местные, до перегенерации клиента. */
export type MailSettingsSource = 'admin' | 'env' | 'none';

export interface MailSettingsStatus {
    configured: boolean;
    source: MailSettingsSource;
    host: string | null;
    port: number | null;
    secure: boolean;
    login: string | null;
    passwordSet: boolean;
    from: string | null;
    warnings: string[];
    envAvailable: boolean;
    updatedAt: string | null;
    updatedBy: string | null;
}

export interface MailSettingsUpdate {
    host: string;
    port: number;
    login: string;
    password?: string | null;
    from?: string | null;
}

export interface MailTestResult {
    ok: boolean;
    message: string;
    details: string[];
}

/** Поля формы — как введены. */
export interface MailForm {
    host: string;
    port: string;
    login: string;
    password: string;
    from: string;
}

export type MailFormField = keyof MailForm;
export type MailFormErrors = Partial<Record<MailFormField, string>>;

/** keep — можно оставить сохранённый; again — сменили сервер или ящик. */
export type MailPasswordRule = 'keep' | 'again' | 'needed';
