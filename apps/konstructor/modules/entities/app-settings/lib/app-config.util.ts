import { toAlertLevel, type AlertLevels } from '@/modules/entities/composition';
import type { KonstructorAppSettings } from '../model/dto';
import { DEFAULT_KONSTRUCTOR_APP_CONFIG, type KonstructorAppConfig } from '../model/types';

const asBoolean = (value: unknown, fallback: boolean): boolean =>
    typeof value === 'boolean' ? value : value === 'true' ? true : value === 'false' ? false : fallback;

/** Строгость отдела; нет ключа (старый бэк) или незнакомое значение — дефолт реестра. */
const asAlertLevels = (filling: unknown, lt: unknown, fallback: AlertLevels): AlertLevels => ({
    filling: toAlertLevel(filling) ?? fallback.filling,
    lt: toAlertLevel(lt) ?? fallback.lt,
});

/** Настройка-список (коды через запятую) → коды без повторов; ключа нет (старый бэк) — null. */
const asCodes = (value: unknown): string[] | null =>
    typeof value === 'string'
        ? [
              ...new Set(
                  value
                      .split(',')
                      .map(code => code.trim())
                      .filter(Boolean),
              ),
          ]
        : null;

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
    // ключи реестра alert_level_<группа>_<отдел>
    alertLevels: {
        sales: asAlertLevels(
            settings.alertLevelFillingSales,
            settings.alertLevelLtSales,
            DEFAULT_KONSTRUCTOR_APP_CONFIG.alertLevels.sales,
        ),
        service: asAlertLevels(
            settings.alertLevelFillingService,
            settings.alertLevelLtService,
            DEFAULT_KONSTRUCTOR_APP_CONFIG.alertLevels.service,
        ),
    },
    // ключ реестра supply_light_handover_enabled приходит как supplyLightHandoverEnabled
    lightHandoverEnabled: asBoolean(
        settings.supplyLightHandoverEnabled,
        DEFAULT_KONSTRUCTOR_APP_CONFIG.lightHandoverEnabled,
    ),
    // ключи реестра supply_report_*; пустой список обязательных — ни одного обязательного
    supplyReport: {
        companyFields: asCodes(settings.supplyReportCompanyFields) ?? [],
        hiddenFields: asCodes(settings.supplyReportFieldsHidden) ?? [],
        requiredFields: asCodes(settings.supplyReportFieldsRequired),
        requiredMode: settings.supplyReportRequiredMode === 'block' ? 'block' : 'warn',
    },
});
