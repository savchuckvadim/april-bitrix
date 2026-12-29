import type { EV_SS_BXCHECKBOX, EV_SS_CheckList } from '../type/event-ss-type';

const DONE = 'Y';

/** Чек-лист без своего названия Битрикс хранит под служебным. */
const UNNAMED_TITLE = /^BX_CHECKLIST_(\d+)$/;
const SELF_NAMED_TITLE = /^чек-?лист/i;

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

export const getCheckListTitle = ({
    TITLE,
}: Pick<EV_SS_CheckList, 'TITLE'>): string => {
    const title = TITLE?.trim();
    if (!title) return 'Чек-лист';
    const number = title.match(UNNAMED_TITLE)?.[1];
    if (number) return `Чек-лист ${number}`;
    return SELF_NAMED_TITLE.test(title) ? title : `Чек-лист: ${title}`;
};

/** Сколько пунктов выполнено — для полосы и подписи к ней. */
export const getProgress = (checkList: EV_SS_CheckList) => {
    const total = checkList.checkboxes.length;
    const completed = getCompletedCount(checkList);
    return {
        total,
        completed,
        percent: total ? Math.round((completed / total) * 100) : 0,
        isAllDone: completed === total,
    };
};
