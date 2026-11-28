import type { ToneBadgeProps } from '@workspace/april-ui/badges';

type SaveNoteTone = NonNullable<ToneBadgeProps['tone']>;

export interface DealFieldsSaveNote {
    tone: SaveNoteTone;
    text: string;
    /** Подсказка по наведению: как именно уходит значение */
    title: string;
}

/**
 * Пометка в шапке карточки полей сделки: куда уходит значение. Со сделкой поле
 * пишется в Bitrix при уходе с поля, без сделки значение попадёт только в документ.
 */
export const dealFieldsSaveNote = (hasDeal: boolean): DealFieldsSaveNote =>
    hasDeal
        ? {
              tone: 'success',
              text: 'сохраняется в сделку сразу',
              title: 'Поле записывается в сделку Bitrix, как только вы уходите с него',
          }
        : {
              tone: 'warning',
              text: 'сделки ещё нет, уйдёт только в документ',
              title: 'Сделку нужно создать: без неё значения остаются только в документе',
          };
