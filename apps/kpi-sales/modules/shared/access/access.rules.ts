import { AccessContext, EAccessFeature } from './access.types';

/** Оба уровня включения AI-аналитики: константа приложения + портал. */
const isAiEnabled = (ctx: AccessContext): boolean =>
    ctx.features.aiAnalytics && ctx.features.aiAnalyticsPortalEnabled;

/**
 * ЦЕНТРАЛЬНАЯ ТАБЛИЦА ПРАВ — единственное место, где настраивается
 * «кому что видно». Новое ограничение = ключ в EAccessFeature + правило
 * здесь; потребители ничего не знают о ролях, только useAccess(key).
 *
 * Текущие правила:
 * - FINANCE_TAB: флаг приложения включён И (суперюзер ИЛИ руководитель
 *   отдела 'op' ИЛИ вышестоящий 'cup'). Руководители групп и рядовые —
 *   не видят. Скоуп ДАННЫХ отдельно не ограничиваем: assignedIds всегда
 *   идут из периметра структуры (op видит свой отдел, cup — все отделы
 *   при isMulti) — это уже обеспечивает computeDepartmentScope.
 * - VIEW_AS: только реальный суперюзер (кнопка не исчезает в самом
 *   режиме viewAs — иначе из него не выйти).
 * - REPORT_RECALCULATE: суперюзер ИЛИ любой руководитель (группы, отдела,
 *   вышестоящий) — как AIRTIME_TEAM.
 *
 * Задел: когда настройки прав станут пер-портальными (санка с бэка,
 * appActions.setFeatures), правила останутся прежними — поменяется
 * только источник ctx.features.
 */
export const ACCESS_RULES: Record<
    EAccessFeature,
    (ctx: AccessContext) => boolean
> = {
    [EAccessFeature.FINANCE_TAB]: ctx =>
        ctx.features.financeTab &&
        (ctx.isSuperUser || ctx.headOf === 'op' || ctx.headOf === 'cup'),

    [EAccessFeature.VIEW_AS]: ctx => ctx.isRealSuperUser,

    // Командное эфирное время — любой руководитель (group/op/cup) или
    // суперюзер; рядовой менеджер видит только собственную карточку
    // (данные и так порезаны периметром — правило страхует UI).
    [EAccessFeature.AIRTIME_TEAM]: ctx =>
        ctx.isSuperUser || ctx.headOf !== null,

    // Публичные ссылки на отчёт — ВРЕМЕННО только суперюзер (обкатка в
    // проде); после проверки вернуть руководителей:
    // ctx.isSuperUser || ctx.headOf !== null
    [EAccessFeature.SHARE_LINKS]: ctx => ctx.isSuperUser,

    // ПЛАНЫ РУКОВОДИТЕЛЯ (не путать с kpi-«планами» из CRM-задач):
    // видеть свои — любой сотрудник при включённой фиче; видеть всех —
    // любой руководитель; настраивать — op/cup и суперюзер.
    [EAccessFeature.PLANS_VIEW]: ctx => ctx.features.plans,

    [EAccessFeature.PLANS_VIEW_ALL]: ctx =>
        ctx.features.plans && (ctx.isSuperUser || ctx.headOf !== null),

    [EAccessFeature.PLANS_CONFIGURE]: ctx =>
        ctx.features.plans &&
        (ctx.isSuperUser || ctx.headOf === 'op' || ctx.headOf === 'cup'),

    // AI-АНАЛИТИКА ОП: два уровня включения (константа приложения И
    // портальный ai_analytics_enabled из settings/get). Кому видна:
    // руководители (суперюзер или любой headOf) — всегда; рядовой
    // менеджер (ctx.isSelf) — только при портальной настройке
    // ai_analytics_self_view_enabled (решение владельца 07.09.2026: по
    // умолчанию витрина только руководителям; бэк при выключенной
    // настройке отвечает менеджеру 403 — правило совпадает с сервером).
    [EAccessFeature.AI_TAB]: ctx =>
        isAiEnabled(ctx) &&
        (ctx.isSuperUser ||
            ctx.headOf !== null ||
            (ctx.isSelf && ctx.features.aiAnalyticsSelfViewEnabled)),

    [EAccessFeature.AI_VIEW_ALL]: ctx =>
        isAiEnabled(ctx) && (ctx.isSuperUser || ctx.headOf !== null),

    // Уровни менеджеров (settings/save) — как PLANS_CONFIGURE: op/cup и
    // суперюзер; руководителю группы сервер вернёт 403.
    [EAccessFeature.AI_CONFIGURE]: ctx =>
        isAiEnabled(ctx) &&
        (ctx.isSuperUser || ctx.headOf === 'op' || ctx.headOf === 'cup'),

    // «Разборы звонков»: список спрашивается от имени РЕАЛЬНОГО пользователя
    // (личные ссылки и отзыв — его), поэтому суперпользователь видит раздел
    // и в режиме «Смотреть как…» (isRealSuperUser), руководитель — по своей
    // роли. В «Смотреть как…» headOf — чужой, но режим доступен только
    // суперпользователю, так что правило от этого не меняется.
    [EAccessFeature.AI_CALL_REVIEWS]: ctx =>
        isAiEnabled(ctx) && (ctx.isRealSuperUser || ctx.headOf !== null),

    // «Движение сделок»: ручки спрашиваются от эффективного пользователя —
    // руководитель по своей роли, суперпользователь вне «Смотреть как…».
    // Менеджеру подвкладка не показывается, даже если витрина ему открыта.
    [EAccessFeature.AI_DEAL_MOVEMENT]: ctx =>
        isAiEnabled(ctx) && (ctx.isSuperUser || ctx.headOf !== null),

    // «Пересчитать» отчёт: тяжёлый расчёт на сервере — любой руководитель
    // (group/op/cup) или суперюзер, как командное эфирное время; рядовой
    // менеджер кнопку не видит.
    [EAccessFeature.REPORT_RECALCULATE]: ctx =>
        ctx.isSuperUser || ctx.headOf !== null,

    // Подпись «рассчитано …» — служебная: реальный суперпользователь, и в
    // «Смотреть как…» тоже. Руководителю и менеджеру не показывается.
    [EAccessFeature.REPORT_CALCULATED_AT]: ctx => ctx.isRealSuperUser,

    // «Загрузка данных»: видят и пользуются все сотрудники портала (решение
    // владельца 12.12.2026). Публичная часть (/share) отсекается отдельно —
    // useCanOpenDataImport; в «Смотреть как…» кнопки записи выключены.
    [EAccessFeature.DATA_IMPORT]: () => true,
};

/** Проверка доступа — чистая функция, удобна и вне React (thunks/утилы). */
export const checkAccess = (
    feature: EAccessFeature,
    ctx: AccessContext,
): boolean => ACCESS_RULES[feature](ctx);
