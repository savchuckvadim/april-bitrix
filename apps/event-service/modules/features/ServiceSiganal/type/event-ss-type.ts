import type { IBXChecklistItem } from '@workspace/bitrix';

export type EV_SS_BXCHECKBOX = IBXChecklistItem;

/** Чек-лист сигнала: заголовок и его пункты. */
export interface EV_SS_CheckList extends IBXChecklistItem {
    checkboxes: EV_SS_BXCHECKBOX[];
}
