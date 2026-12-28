import type { GroupMonitoringRow } from '@/modules/entities/pbx/group';
import type { PickItem } from './setting-pick-list';

/**
 * Настройка-группы портала (`pick` = `bitrix-groups` в дескрипторе бэка):
 * значение — номера рабочих групп Битрикс24 через запятую. Пример — группы,
 * куда приходят задачи «Сервисный сигнал».
 */
export const isBitrixGroupsPick = (pick: unknown): boolean =>
    pick === 'bitrix-groups';

/**
 * Группы для списка выбора — только живые: группу, которая осталась в нашей
 * базе, а из Битрикса исчезла, выбирать незачем.
 */
export const toGroupPickItems = (
    rows: readonly GroupMonitoringRow[],
): PickItem[] =>
    rows
        .filter(row => row.inBitrix && row.bitrixId)
        .map(row => ({ id: row.bitrixId, name: row.name }));
