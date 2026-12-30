/** Битрикс отдаёт номера то строкой, то числом — передаём дальше как пришли. */
export type BitrixId = number | string;

/** Место, откуда открыли приложение, в том виде, как его отдал Битрикс. */
export interface OpenedPlacement {
    placement?: string;
    options?: unknown;
}

/** Что искать в Битриксе, чтобы найти компанию. */
export type PlacementTarget =
    | { kind: 'deal'; dealId: BitrixId }
    | { kind: 'company'; companyId: BitrixId; placement: string }
    | { kind: 'task'; taskId: BitrixId };

interface CallCardBinding {
    ENTITY_TYPE?: string;
    ENTITY_ID?: BitrixId;
}

interface PlacementOptions {
    ID?: BitrixId;
    taskId?: BitrixId;
    TASK_ID?: BitrixId;
    CRM_ENTITY_TYPE?: string;
    CRM_ENTITY_ID?: BitrixId;
    CRM_BINDINGS?: CallCardBinding[];
    companyId?: BitrixId;
    placement?: string;
    options?: unknown;
}

const COMPANY = 'COMPANY';

const getOptions = (placement: OpenedPlacement): PlacementOptions =>
    placement.options && typeof placement.options === 'object'
        ? (placement.options as PlacementOptions)
        : {};

/**
 * Настраиваемое дело открывает приложение как DEFAULT, а настоящее место
 * кладёт внутрь параметров. Разворачиваем, только если внутри есть и место,
 * и его параметры: бывает одно название рядом с `companyId`.
 */
export const unwrapPlacement = (
    placement: OpenedPlacement,
): OpenedPlacement => {
    const options = getOptions(placement);
    return options.placement && options.options
        ? { placement: options.placement, options: options.options }
        : placement;
};

const getCallCardCompanyId = (options: PlacementOptions) => {
    if (options.CRM_ENTITY_TYPE === COMPANY && options.CRM_ENTITY_ID) {
        return options.CRM_ENTITY_ID;
    }
    const bindings = Array.isArray(options.CRM_BINDINGS)
        ? options.CRM_BINDINGS
        : [];
    return bindings
        .filter(item => item.ENTITY_TYPE === COMPANY && item.ENTITY_ID)
        .at(-1)?.ENTITY_ID;
};

const toCompanyTarget = (
    companyId: BitrixId | undefined,
    placement: string = COMPANY,
): PlacementTarget | null =>
    companyId ? { kind: 'company', companyId, placement } : null;

/** `null` — открыли из места, где компании нет (например, из меню). */
export const getPlacementTarget = (
    opened: OpenedPlacement | null | undefined,
): PlacementTarget | null => {
    if (!opened) return null;

    const current = unwrapPlacement(opened);
    const place = current.placement ?? '';
    const options = getOptions(current);

    if (place.includes('DEAL')) {
        return options.ID ? { kind: 'deal', dealId: options.ID } : null;
    }
    if (place.includes(COMPANY)) {
        return toCompanyTarget(options.ID, place);
    }
    if (place.includes('TASK')) {
        const taskId = options.taskId || options.TASK_ID;
        return taskId ? { kind: 'task', taskId } : null;
    }
    if (place.includes('CALL_CARD')) {
        return toCompanyTarget(getCallCardCompanyId(options));
    }
    if (place.includes('DEFAULT')) {
        return toCompanyTarget(options.companyId);
    }
    return null;
};

/** Номер компании из привязок задачи: `['CO_12', 'D_7']` → 12. */
export const getCompanyIdFromTask = (
    bindings: string[] | false | null | undefined,
): number | null => {
    const companies = (Array.isArray(bindings) ? bindings : []).filter(item =>
        item.includes('CO'),
    );
    return Number(companies.at(-1)?.split('_')[1]) || null;
};
