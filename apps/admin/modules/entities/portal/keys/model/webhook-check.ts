/** Итог проверки вебхука портала (`nestKey`) — см. бэк WebhookCheckDto. */
export const WEBHOOK_CHECK_STATUSES = ['ok', 'not_admin', 'not_set', 'not_webhook', 'rejected'] as const;
export type WebhookCheckStatus = (typeof WEBHOOK_CHECK_STATUSES)[number];

/** Совпадает ли `nestKey` с ключом из Laravel. */
export const WEBHOOK_LEGACY_MATCHES = ['same', 'different', 'missing', 'unknown'] as const;
export type WebhookLegacyMatch = (typeof WEBHOOK_LEGACY_MATCHES)[number];

export interface WebhookOwner {
    id: number | null;
    name: string;
    isAdmin: boolean;
}

export interface WebhookCheck {
    status: WebhookCheckStatus;
    message: string;
    masked: string | null;
    owner: WebhookOwner | null;
    legacy: WebhookLegacyMatch;
}
