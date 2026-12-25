import { connectionLinks } from '@/modules/entities/portal/connection/consts/connection.const';
import { portalPeopleHref } from '@/modules/entities/portal/people/consts/people-routes.const';

/** Адрес вкладки «Возможности» портала. */
export const portalFeaturesHref = (portalId: number): string =>
    `/portal/${portalId}/features`;

/** Куда ведут подсказки экрана. */
export const featuresLinks = {
    /** Здесь порталу включают отдел продаж и отдел сервиса. */
    settings: connectionLinks.settings,
    /** Здесь выбирают, кто получает рассылки. */
    people: portalPeopleHref,
} as const;
