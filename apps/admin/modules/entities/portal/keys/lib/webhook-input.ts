import { WEBHOOK_INPUT_ERROR as ERROR } from '../consts/webhook-key.const';

/** Итог разбора введённого вебхука: ключ `rest/<id>/<код>` или что не так. */
export type WebhookInput =
    | { ok: true; key: string }
    | { ok: false; error: string };

const WEBHOOK_PATH = /^rest\/(\d+)\/([A-Za-z0-9]+)\/?$/;
const FULL_ADDRESS = /^https?:\/\//i;

const fail = (error: string): WebhookInput => ({ ok: false, error });

/**
 * Приводит вставленное к виду, в котором вебхук хранит сервер. Ручка
 * сохранения ключа значение не разбирает, а полный адрес из Битрикс24 шаг
 * «Вебхук» верным не считает — поэтому разбор здесь. Правила те же, что у
 * сервера (`parseBitrixWebhook` в @lib/portal-lib).
 */
export const parseWebhookInput = (
    input: string,
    portalDomain: string | null,
): WebhookInput => {
    const raw = input.trim();
    if (!raw) return fail(ERROR.empty);

    let path = raw;
    if (FULL_ADDRESS.test(raw)) {
        if (!URL.canParse(raw)) return fail(ERROR.format);
        const url = new URL(raw);
        const host = url.hostname.toLowerCase();
        if (portalDomain && host !== portalDomain.trim().toLowerCase()) {
            return fail(ERROR.otherPortal(host, portalDomain));
        }
        path = url.pathname;
    }

    const match = WEBHOOK_PATH.exec(path.replace(/^\/+/, ''));
    return match
        ? { ok: true, key: `rest/${match[1]}/${match[2]}` }
        : fail(ERROR.format);
};
