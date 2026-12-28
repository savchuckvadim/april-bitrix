import { KPI_COMMERCE_CLIENT_TYPE_CODES } from '@/modules/shared/lib/kpi-tag-indicator-codes.util';
import type { PortalViewSettings } from '../model/types';

/** Ручки вида отчёта на бэке kpi-report-sales. */
export const PORTAL_VIEW_GET_URL = '/api/kpi-report/portal-view/get';
export const PORTAL_VIEW_SAVE_URL = '/api/kpi-report/portal-view/save';

/** Страница настроек отчёта (без обвязки отчёта, как «Разборы звонков»). */
export const REPORT_SETTINGS_PATH = '/settings';

/**
 * Группы каталога показателей: events — колонки таблицы событий,
 * callings — бакеты звонков, plans — колонки планов.
 */
export const PORTAL_VIEW_INDICATOR_GROUPS = ['events', 'callings', 'plans'] as const;

/** Предел длины своего названия показателя (после обрезки пробелов; тот же у бэка). */
export const PORTAL_VIEW_LABEL_MAX_LENGTH = 60;

/**
 * Безопасные значения до ответа бэка и при его сбое: ничего не скрыто,
 * графики есть, своих названий нет, колонки планов, эфирного времени, «К исполнению»,
 * отдельные звонки по решению и «Просрочено (задачи)» выключены, подколонок нет;
 * вид таблиц по умолчанию — как до 15.12 (групп нет, полные названия);
 * колонки по умолчанию — все.
 */
export const defaultPortalViewSettings = (): PortalViewSettings => ({
    tabsHidden: [],
    chartsEnabled: true,
    badgesMain: [],
    labels: {},
    plansEvents: false,
    plansMerged: false,
    plansCallings: false,
    airtimeMerged: false,
    planColumnsHidden: [],
    dueEnabled: false,
    decisionCallsEnabled: false,
    tasksOverdueEnabled: false,
    tagColumns: [],
    clientTypeSplit: [],
    takenToWorkEnabled: false,
    takenToWorkCommerceTypes: [...KPI_COMMERCE_CLIENT_TYPE_CODES],
    sentToDecisionEnabled: false,
    tableGroups: false,
    tableHeaderMode: 'full',
    defaultColumns: [],
    columnsForAllAt: null,
    updatedBy: null,
    updatedAt: null,
});
