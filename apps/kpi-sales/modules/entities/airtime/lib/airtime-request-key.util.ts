/** Формат ключа = requestKey бэка: `${from}|${to}|${sortedIds}`. */
export const buildAirtimeRequestKey = (
    from: string,
    to: string,
    users: readonly { ID?: string | number }[],
): string =>
    `${from}|${to}|${users
        .map(user => Number(user.ID))
        .sort((a, b) => a - b)
        .join('_')}`;
