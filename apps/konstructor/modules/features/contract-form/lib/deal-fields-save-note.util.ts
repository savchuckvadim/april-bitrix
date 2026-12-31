import type { ToneBadgeProps } from '@workspace/april-ui/badges';
import type { PeriodStore } from '@/modules/entities/service-offer';

type SaveNoteTone = NonNullable<ToneBadgeProps['tone']>;

export interface DealFieldsSaveNote {
    tone: SaveNoteTone;
    text: string;
    /** Подсказка по наведению: как именно уходит значение */
    title: string;
}

/**
 * Пометка в шапке карточки полей сделки: куда уходит значение. Со сделкой поле
 * пишется в Bitrix при уходе с поля, в следующем периоде отдела сервиса — в его
 * элемент смарта; без сделки значение попадёт только в документ.
 */
const SAVE_NOTE: Readonly<Record<PeriodStore, DealFieldsSaveNote>> = {
    deal: {
        tone: 'success',
        text: 'сохраняется в сделку сразу',
        title: 'Поле записывается в сделку Bitrix, как только вы уходите с него',
    },
    'next-period': {
        tone: 'success',
        text: 'сохраняется в следующий период сразу',
        title: 'Поле записывается в следующий период, как только вы уходите с него. Поля действующего комплекта не меняются',
    },
    'next-period-unsaved': {
        tone: 'warning',
        text: 'следующий период ещё не сохранён',
        title: 'Введённое запишется, когда следующий период сохранится: кнопкой «Сохранить сделку» на «Ценах» или при формировании документа',
    },
    'no-deal': {
        tone: 'warning',
        text: 'сделки ещё нет, уйдёт только в документ',
        title: 'Сделку нужно создать: без неё значения остаются только в документе',
    },
};

export const dealFieldsSaveNote = (store: PeriodStore): DealFieldsSaveNote => SAVE_NOTE[store];
