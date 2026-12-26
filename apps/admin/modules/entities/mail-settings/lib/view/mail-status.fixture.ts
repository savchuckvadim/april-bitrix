import type { MailSettingsStatus } from '../../model';

/** Настроенная из админки почта — для тестов. */
export const mailStatusFixture = (
    patch: Partial<MailSettingsStatus> = {},
): MailSettingsStatus => ({
    configured: true,
    source: 'admin',
    host: 'smtp.yandex.ru',
    port: 465,
    secure: true,
    login: 'a@example.ru',
    passwordSet: true,
    from: 'a@example.ru',
    warnings: [],
    envAvailable: true,
    updatedAt: null,
    updatedBy: null,
    ...patch,
});
