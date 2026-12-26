import { connectionLinks } from '@/modules/entities/portal/connection/consts/connection.const';

/** Адрес вкладки «Сотрудники» портала. */
export const portalPeopleHref = (portalId: number): string =>
    `/portal/${portalId}/people`;

/** Куда ведут подсказки под таблицей. */
export const peopleLinks = {
    /** Списки получателей, которых нет на этом экране. */
    settings: connectionLinks.settings,
    /** «Дать доступ» человеку, которого нет в Битрикс24, — на «Кабинете». */
    withoutBitrix: connectionLinks.cabinet,
} as const;
