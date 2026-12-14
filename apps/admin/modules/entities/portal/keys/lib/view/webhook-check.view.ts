import type { WebhookCheck, WebhookCheckStatus, WebhookLegacyMatch } from '../../model/webhook-check';

/** Короткая подпись итога для значка. */
export const WEBHOOK_STATUS_TITLE: Record<WebhookCheckStatus, string> = {
    ok: 'работает',
    not_admin: 'работает, не админ',
    not_set: 'не задан',
    not_webhook: 'не вебхук',
    rejected: 'не принят',
};

/** Пояснение к сравнению с ключом из Laravel. */
export const WEBHOOK_LEGACY_TITLE: Record<WebhookLegacyMatch, string> = {
    same: 'Совпадает с ключом из Laravel — после выкладки ничего не меняется.',
    different: 'Отличается от ключа из Laravel — после выкладки бэкенд пойдёт вебхуком из nestKey.',
    missing: 'В Laravel ключа нет — бэкенд пойдёт вебхуком из nestKey.',
    unknown: 'Laravel не ответил — сравнить не удалось.',
};

/** Тон значка: ок, внимание, ошибка. */
export type WebhookTone = 'ok' | 'warn' | 'fail';

export const webhookTone = (check: WebhookCheck): WebhookTone => {
    if (check.status === 'rejected') return 'fail';
    if (check.status === 'ok') return 'ok';
    return 'warn';
};

/** «Иван Петров (ID 1, администратор)». */
export const webhookOwnerText = (check: WebhookCheck): string | null => {
    const owner = check.owner;
    if (!owner) return null;
    const parts = [owner.id !== null ? `ID ${owner.id}` : null, owner.isAdmin ? 'администратор' : 'не администратор'];
    return `${owner.name || 'без имени'} (${parts.filter(Boolean).join(', ')})`;
};
