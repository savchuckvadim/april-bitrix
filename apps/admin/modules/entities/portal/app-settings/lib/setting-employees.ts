/**
 * Настройка-сотрудники портала (`pick` = `bitrix-user[s]` в дескрипторе
 * бэка). Коды перечислены явно: раньше сюда попадал любой незнакомый вид
 * выбора, и вместо стадии или группы в настройку ушёл бы номер сотрудника.
 */
export const isEmployeePick = (pick: unknown): boolean =>
    pick === 'bitrix-users' || pick === 'bitrix-user';
