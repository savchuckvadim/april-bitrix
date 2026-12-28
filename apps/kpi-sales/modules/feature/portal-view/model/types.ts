/**
 * Типы «вида отчёта» портала. Ручки новые — клиент не сгенерирован, типы
 * написаны по контракту бэка (kpi-report `portal-view/get|save`) вручную.
 */
import type { CallViewSettings } from '@/modules/entities/call-view';
import type { ReportTableHeaderMode } from '@/modules/feature/report-table-view/consts/report-table-view.consts';
import type { PORTAL_VIEW_INDICATOR_GROUPS } from '../consts/portal-view.consts';

/** Группа бейджа в списке разборов: общие или из методики портала. */
export type PortalViewBadgeGroup = 'general' | 'methodology';

/** Группа показателя на странице настроек (коды — PORTAL_VIEW_INDICATOR_GROUPS). */
export type PortalViewIndicatorGroup =
    (typeof PORTAL_VIEW_INDICATOR_GROUPS)[number];

/** Признак события и показатели, у которых есть подколонка «в т. ч. <признак>». */
export interface PortalViewTagColumn {
    /** Код признака. */
    tag: string;
    /** Коды показателей (колонок событий) с подколонкой; пустым набор не хранится. */
    indicators: string[];
}

/** Признак события портала: код и название для человека. */
export interface PortalViewTagOption {
    code: string;
    title: string;
}

/** Портальные настройки вида отчёта. */
export interface PortalViewSettings {
    /** Коды скрытых вкладок: events | callings | merged | digest | finance | ai | call_reviews. */
    tabsHidden: string[];
    /** Показывать ли графики (на телефоне скрыты всегда). */
    chartsEnabled: boolean;
    /** Бейджи, видимые сразу, в порядке показа; пусто — набор по умолчанию. */
    badgesMain: string[];
    /**
     * Свои названия показателей: ключ `ev:<innerCode>`, `call:<id бакета>`,
     * `plan:<код плана>`; значение — непустое название для показа. Данные
     * отчёта не меняются: название подставляется только при выводе.
     */
    labels: Record<string, string>;
    /** Колонки планов на вкладках «Все» и «События». */
    plansEvents: boolean;
    /** Колонки планов в «Объединённом отчёте». */
    plansMerged: boolean;
    /** Колонки планов на вкладке «Звонки» (только интерфейс, не Excel). */
    plansCallings: boolean;
    /** Колонка «Эфирное время» в «Объединённом отчёте» — после звонков. */
    airtimeMerged: boolean;
    /** Коды плановых показателей, чью колонку не выводить; пусто — все. */
    planColumnsHidden: string[];
    /**
     * Показатели «К исполнению» в таблице событий: сколько клиентов у
     * сотрудника запланировано на период по дате следующей коммуникации
     * (всего и по звонкам, заявкам с сайта, презентациям). Выключено — бэк
     * колонки не считает и не отдаёт, в каталоге показателей их нет.
     */
    dueEnabled: boolean;
    /**
     * Звонки по решению отдельными колонками «в т. ч.» («План Звонок по
     * решению», «Звонок по решению»); в «Звонке» и сводных они остаются.
     * Выключено — бэк колонки не считает и не отдаёт, в каталоге их нет.
     */
    decisionCallsEnabled: boolean;
    /**
     * «Просрочено (задачи)» последней колонкой таблицы событий: задачи
     * группы обзвона со сроком в периоде, закрытые позже срока или не
     * закрытые после него. Выключено — бэк колонку не считает и не отдаёт.
     */
    tasksOverdueEnabled: boolean;
    /** Подколонки «в т. ч. <признак>»: признак и коды показателей с подколонкой. */
    tagColumns: PortalViewTagColumn[];
    /**
     * Разрез по типу клиента (бюджет / коммерсы / прочие): коды показателей
     * или подколонок признака (`<база>__tag__<признак>`).
     */
    clientTypeSplit: string[];
    /**
     * «ИП, физлица и адвокаты — коммерция»: в «коммерсах» и ИП, физлица,
     * адвокаты, а вместо «прочих» — подколонка «тип не задан». Сервер
     * присылает поле только включённым; нет — выключено.
     */
    clientTypeCommerceMerge?: boolean;
    /**
     * Колонки «Взято в работу» (всего, бюджет, коммерсы) в конце таблицы
     * событий — записи с автоматическим признаком. Старый сервер поля не
     * знает — выключено.
     */
    takenToWorkEnabled: boolean;
    /** Типы клиента, которые «Взято в работу» считает коммерцией (коды). */
    takenToWorkCommerceTypes: string[];
    /** Колонка «На решение» в конце таблицы событий. */
    sentToDecisionEnabled: boolean;
    /**
     * «Быстрые периоды в шапке отчёта»: «День / Неделя / Месяц», стрелки и
     * подпись периода над отчётом. Включает владелец в админке по порталу;
     * сервер присылает поле только включённым, нет (и старый сервер) —
     * выключено, шапка прежняя.
     */
    quickPeriods?: boolean;
    /**
     * Вид таблиц по умолчанию: группы колонок в шапке — у тех, кто не
     * выбирал свой вид в «Моей таблице». Старый сервер поля не знает —
     * выключено (как до 15.12).
     */
    tableGroups: boolean;
    /** Вид шапки таблиц по умолчанию; старый сервер — полные названия. */
    tableHeaderMode: ReportTableHeaderMode;
    /**
     * Колонки таблицы событий по умолчанию (коды показателей) — у тех, кто
     * не выбирал их сам в фильтре отчёта; пусто — все колонки.
     */
    defaultColumns: string[];
    /** Когда набор колонок применили всем (ISO); null — не применяли. */
    columnsForAllAt: string | null;
    /**
     * Вид разбора звонка: раскладка страницы звонка и что сервер скрывает.
     * Нет поля — сервер этих настроек ещё не знает (страница настроек
     * показывает пометку вместо переключателей).
     */
    callView?: CallViewSettings;
    /** Кто менял последним. */
    updatedBy: string | null;
    /** Когда менял последний раз (ISO). */
    updatedAt: string | null;
}

/** Вкладка, которую можно скрыть: код и название для человека. */
export interface PortalViewTabOption {
    code: string;
    name: string;
    /**
     * Вкладку видят все сотрудники портала («Все», «События», «Звонки»,
     * «Объединённый отчёт», «Дайджест»); остальные показываются по правам.
     * Хотя бы одна общая вкладка остаётся видимой, последнюю не выключить.
     */
    common: boolean;
}

/** Бейдж, который можно вынести в видимые сразу. */
export interface PortalViewBadgeOption {
    id: string;
    title: string;
    /** Пояснение — подсказка к бейджу. */
    hint: string | null;
    group: PortalViewBadgeGroup;
    /** Типы звонков, к которым относится бейдж методики. */
    callTypes: string[];
    /** Виден сразу, пока портал набор не менял. */
    mainByDefault: boolean;
}

/** Методика портала, чьи бейджи показаны во второй группе. */
export interface PortalViewMethodology {
    code: string;
    title: string;
}

/** Показатель отчёта, которому можно задать своё название (каталог портала). */
export interface PortalViewIndicator {
    /** Ключ своего названия: `ev:…`, `call:…` или `plan:…`. */
    key: string;
    group: PortalViewIndicatorGroup;
    /** Исходное название показателя (у колонки плана — название по умолчанию). */
    name: string;
    /** У колонки плана — ключ показателя-факта, перед которым она стоит; иначе null. */
    factKey: string | null;
}

/** Справочники для формы настроек. */
export interface PortalViewOptions {
    tabs: PortalViewTabOption[];
    badges: PortalViewBadgeOption[];
    methodology: PortalViewMethodology | null;
    /** Каталог показателей: события в порядке отчёта, бакеты звонков, колонки планов. */
    indicators: PortalViewIndicator[];
    /** Признаки портала с названиями (всегда есть «Взят в работу»). */
    tags: PortalViewTagOption[];
    /** Коды колонок событий, у которых могут быть подколонки, в порядке отчёта. */
    breakdownBases: string[];
}

/** Ответ обеих ручек (get и save). */
export interface PortalViewResponse {
    view: PortalViewSettings;
    /** Пользователь может менять настройки (руководитель группы и выше, суперпользователь). */
    canEdit: boolean;
    /** Может менять вид таблиц портала по умолчанию (только суперпользователь). */
    canEditTableView: boolean;
    /** Ссылка на чат поддержки; null — не настроена. */
    supportUrl: string | null;
    options: PortalViewOptions;
}

/** Общая часть тела запросов: портал и РЕАЛЬНЫЙ пользователь сессии. */
export interface PortalViewRequest {
    domain: string;
    requesterUserId: string;
}

/** Что меняем при сохранении: пропущенное поле остаётся как есть. */
export interface PortalViewSaveBody {
    tabsHidden?: string[];
    chartsEnabled?: boolean;
    badgesMain?: string[];
    /** Свои названия целиком; пустое название — «как было». */
    labels?: Record<string, string>;
    plansEvents?: boolean;
    plansMerged?: boolean;
    plansCallings?: boolean;
    /** «Эфирное время» в «Объединённом отчёте» у всех на портале. */
    airtimeMerged?: boolean;
    planColumnsHidden?: string[];
    /** Показатели «К исполнению» у всех на портале. */
    dueEnabled?: boolean;
    /** Звонки по решению отдельными колонками у всех на портале. */
    decisionCallsEnabled?: boolean;
    /** «Просрочено (задачи)» у всех на портале. */
    tasksOverdueEnabled?: boolean;
    /** Подколонки признаков целиком (набор заменяется). */
    tagColumns?: PortalViewTagColumn[];
    /** Разрез по типу клиента целиком (список заменяется). */
    clientTypeSplit?: string[];
    /** «ИП, физлица и адвокаты — коммерция» у всех на портале. */
    clientTypeCommerceMerge?: boolean;
    /** Колонки «Взято в работу» у всех на портале. */
    takenToWorkEnabled?: boolean;
    /** Типы клиента «коммерции» в «Взято в работу» (список заменяется). */
    takenToWorkCommerceTypes?: string[];
    /** Колонка «На решение» у всех на портале. */
    sentToDecisionEnabled?: boolean;
    /** Группы колонок в шапке по умолчанию (только суперпользователь). */
    tableGroups?: boolean;
    /** Вид шапки таблиц по умолчанию (только суперпользователь). */
    tableHeaderMode?: ReportTableHeaderMode;
    /** Колонки по умолчанию целиком; пусто — все (только суперпользователь). */
    defaultColumns?: string[];
    /** Применить колонки портала и к тем, кто выбирал свои (только суперпользователь). */
    applyColumnsToAll?: true;
    /** Вид разбора звонка: меняются только переданные поля. */
    callView?: Partial<CallViewSettings>;
}

export type PortalViewSaveRequest = PortalViewRequest & PortalViewSaveBody;
