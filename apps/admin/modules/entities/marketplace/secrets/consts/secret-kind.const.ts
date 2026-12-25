import type { SecretKind } from '../lib/secret-kind';

/** Какие ключи показаны при открытии страницы. */
export const DEFAULT_SECRET_KIND: SecretKind = 'local';

/** Положения переключателя вида и пояснение под ним. */
export const SECRET_KIND_VIEW: Record<
    SecretKind,
    { label: string; hint: string }
> = {
    local: {
        label: 'Локальные приложения порталов',
        hint: 'У каждого портала свои client_id и client_secret — это ключи его собственного локального приложения. Вносить и менять их удобнее в шагах подключения портала.',
    },
    shared: {
        label: 'Приложение Маркета и прочие',
        hint: 'Одна пара ключей на все порталы. Приложение Маркета сейчас не используется.',
    },
};
