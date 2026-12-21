import type { KonstructorAppSettings } from '../model/dto';
import { DEFAULT_KONSTRUCTOR_APP_CONFIG, type KonstructorAppConfig } from '../model/types';

const asBoolean = (value: unknown, fallback: boolean): boolean =>
    typeof value === 'boolean' ? value : value === 'true' ? true : value === 'false' ? false : fallback;

/** Плоский ответ бэка → типизированный конфиг; незнакомые ключи игнорируются. */
export const toAppConfig = (settings: KonstructorAppSettings): KonstructorAppConfig => ({
    zakupkiEnabled: asBoolean(settings.zakupkiEnabled, DEFAULT_KONSTRUCTOR_APP_CONFIG.zakupkiEnabled),
    // ключ реестра konstructor_invoices_enabled приходит как konstructorInvoicesEnabled
    invoicesEnabled: asBoolean(
        settings.konstructorInvoicesEnabled,
        DEFAULT_KONSTRUCTOR_APP_CONFIG.invoicesEnabled,
    ),
    // ключ реестра requisites_lookup_enabled приходит как requisitesLookupEnabled
    requisitesLookupEnabled: asBoolean(
        settings.requisitesLookupEnabled,
        DEFAULT_KONSTRUCTOR_APP_CONFIG.requisitesLookupEnabled,
    ),
});
