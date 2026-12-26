import type { NavSection } from '../model/navigation.types';
import { AI_SECTION } from './sections/ai.const';
import { CATALOG_SECTION } from './sections/catalog.const';
import { CLIENTS_SECTION } from './sections/clients.const';
import { HOME_SECTION } from './sections/home.const';
import { MONITORING_SECTION } from './sections/monitoring.const';
import { SETTINGS_SECTION } from './sections/settings.const';

/**
 * Меню админки — одно описание и для шапки, и для бокового меню: раздел шапки
 * → подразделы → страницы. Меню карточки портала — в `portal-nav.const.ts`.
 *
 * Новую страницу добавляют в файл её раздела. Страницу вне подразделов и адрес
 * без страницы ловит `nav-coverage.test.ts`.
 */
export const NAV_SECTIONS: readonly NavSection[] = [
    HOME_SECTION,
    CLIENTS_SECTION,
    CATALOG_SECTION,
    AI_SECTION,
    MONITORING_SECTION,
    SETTINGS_SECTION,
];
