import {
    connectionLinks,
    portalConnectionHref,
} from '@/modules/entities/portal/connection/consts/connection.const';
import { CONNECTION_STEP_PARAM } from '@/modules/entities/portal/connection/consts/step-param.const';

/** Адрес вкладки «Сотрудники» портала. */
export const portalPeopleHref = (portalId: number): string =>
    `/portal/${portalId}/people`;

/** Куда ведут подсказки под таблицей. */
export const peopleLinks = {
    /** Списки получателей, которых нет на этом экране. */
    settings: connectionLinks.settings,
    /** Форма доступа для человека, которого нет в Битрикс24. */
    withoutBitrix: (portalId: number): string =>
        `${portalConnectionHref(portalId)}?${CONNECTION_STEP_PARAM}=owner`,
} as const;
