/** local — ключи локального приложения портала, shared — одна пара на все порталы. */
export const SECRET_KINDS = ['local', 'shared'] as const;
export type SecretKind = (typeof SECRET_KINDS)[number];

/**
 * Приставка кода ключей локального приложения: `garant_local:<домен>` —
 * конвенция бэка, та же, по которой код собирает форма (`SecretForm`).
 */
const LOCAL_APP_CODE_PREFIX = 'garant_local:';

/** Чьи это ключи — по коду записи. */
export const secretKind = (code: string): SecretKind =>
    code.startsWith(LOCAL_APP_CODE_PREFIX) ? 'local' : 'shared';

/** Записи выбранного вида, порядок прежний. */
export const filterSecretsByKind = <T extends { code: string }>(
    secrets: readonly T[],
    kind: SecretKind,
): T[] => secrets.filter(secret => secretKind(secret.code) === kind);

/** Значение переключателя — известный вид ключей. */
export const isSecretKind = (value: string): value is SecretKind =>
    SECRET_KINDS.some(kind => kind === value);
