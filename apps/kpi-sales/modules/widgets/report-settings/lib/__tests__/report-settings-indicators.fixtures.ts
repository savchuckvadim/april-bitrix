import type {
    PortalViewIndicator,
    PortalViewIndicatorGroup,
    PortalViewSettings,
} from '@/modules/feature/portal-view';

const indicator = (
    key: string,
    group: PortalViewIndicatorGroup,
    name: string,
    factKey: string | null = null,
): PortalViewIndicator => ({ key, group, name, factKey });

/**
 * Каталог показателей портала, как его отдаёт бэк: события в порядке
 * отчёта (названия — с лишними пробелами, как приходят из списков),
 * бакеты звонков, затем колонки планов с ключом факта.
 */
export const INDICATORS: PortalViewIndicator[] = [
    indicator('ev:presentation_plan', 'events', 'План  Презентация'),
    indicator('ev:presentation_done', 'events', ' Презентация'),
    indicator('call:all', 'callings', 'Все звонки'),
    indicator('call:30', 'callings', 'Звонки > 30 сек'),
    indicator('plan:presentations_done', 'plans', 'Презентации', 'ev:presentation_done'),
    indicator('plan:calls_over_30s', 'plans', 'Звонки > 30 сек', 'call:30'),
];

/**
 * Показатели «К исполнению» — бэк включает их в каталог только при
 * включённой настройке портала (сводный и по группам).
 */
export const DUE_INDICATORS: PortalViewIndicator[] = [
    indicator('ev:result_communication_due', 'events', 'К исполнению'),
    indicator('ev:call_due', 'events', 'К исполнению: звонок'),
    indicator('ev:site_due', 'events', 'К исполнению: заявка с сайта'),
    indicator('ev:presentation_due', 'events', 'К исполнению: презентация'),
];

/** Каталог портала с включёнными показателями «К исполнению». */
export const INDICATORS_WITH_DUE: PortalViewIndicator[] = [...INDICATORS, ...DUE_INDICATORS];

/** Сохранённые настройки портала: ничего своего, колонки планов выключены. */
export const portalView = (patch: Partial<PortalViewSettings> = {}): PortalViewSettings => ({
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
    takenToWorkEnabled: false,
    takenToWorkCommerceTypes: ['commerc', 'ip', 'fiz', 'layer'],
    sentToDecisionEnabled: false,
    tagColumns: [],
    clientTypeSplit: [],
    tableGroups: false,
    tableHeaderMode: 'full',
    defaultColumns: [],
    columnsForAllAt: null,
    updatedBy: null,
    updatedAt: null,
    ...patch,
});

/** Состав колонок без «Просрочено (задачи)» и подколонок — для labelsToSave. */
export const NO_BREAKDOWNS = {
    tasksOverdueEnabled: false,
    takenToWorkEnabled: false,
    takenToWorkCommerceTypes: ['commerc', 'ip', 'fiz', 'layer'],
    sentToDecisionEnabled: false,
    tagColumns: [],
    clientTypeSplit: [],
    clientTypeCommerceMerge: false,
};
