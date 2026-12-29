import type { EV_SS_BXCHECKBOX, EV_SS_CheckList } from '../type/event-ss-type';

const DONE = 'Y';

/** Битрикс отдаёт номера и строкой, и числом; у самого чек-листа родитель 0. */
const isChildOf = (item: EV_SS_BXCHECKBOX, parentId: string | number) =>
    Number(item.PARENT_ID ?? 0) === Number(parentId);

export const isDone = (checkbox: EV_SS_BXCHECKBOX): boolean =>
    checkbox.IS_COMPLETE === DONE;

/** Плоский ответ Битрикса → чек-листы с их пунктами. */
export const toCheckLists = (items: EV_SS_BXCHECKBOX[]): EV_SS_CheckList[] =>
    items
        .filter(item => isChildOf(item, 0))
        .map(checkList => ({
            ...checkList,
            checkboxes: items.filter(item => isChildOf(item, checkList.ID)),
        }));

export const getCompletedCount = (checkList: EV_SS_CheckList): number =>
    checkList.checkboxes.filter(isDone).length;
