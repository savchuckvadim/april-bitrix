import { MAIL_SOURCE_LABELS, MAIL_STATUS_TEXT as TEXT } from '../../consts/mail-settings.const';
import type { MailSettingsStatus } from '../../model';

export interface MailStatusRow {
    label: string;
    value: string;
}

const DASH = '—';

const serverText = ({ host, port, secure }: MailSettingsStatus): string =>
    host ? `${host}:${port ?? DASH} · ${secure ? 'SSL' : 'STARTTLS'}` : DASH;

export const mailStateBadge = (
    status: MailSettingsStatus,
): { label: string; tone: 'success' | 'destructive' } =>
    status.configured
        ? { label: TEXT.configured, tone: 'success' }
        : { label: TEXT.notConfigured, tone: 'destructive' };

export const mailStatusRows = (status: MailSettingsStatus): MailStatusRow[] => [
    { label: TEXT.source, value: MAIL_SOURCE_LABELS[status.source] },
    { label: TEXT.server, value: serverText(status) },
    { label: TEXT.login, value: status.login ?? DASH },
    { label: TEXT.from, value: status.from ?? DASH },
    { label: TEXT.password, value: status.passwordSet ? TEXT.passwordSet : TEXT.passwordNotSet },
];
