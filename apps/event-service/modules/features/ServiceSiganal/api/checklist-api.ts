import { Bitrix } from '@workspace/bitrix';
import type { EV_SS_BXCHECKBOX } from '../type/event-ss-type';

export const fetchCheckListItems = async (
    taskId: number | string,
): Promise<EV_SS_BXCHECKBOX[]> => {
    const response = await Bitrix.getService().checklistItem.getList({
        TASKID: taskId,
    });
    return response?.result ?? [];
};

export const setCheckListItemDone = (
    taskId: number | string,
    itemId: number | string,
    isDone: boolean,
): Promise<unknown> =>
    // В @workspace/bitrix ещё нет типизированного обновления пункта.
    // eslint-disable-next-line no-restricted-syntax
    Bitrix.getService().api.call('task.checklistitem.update', {
        TASKID: taskId,
        ITEMID: itemId,
        FIELDS: { IS_COMPLETE: isDone ? 'Y' : 'N' },
    });
