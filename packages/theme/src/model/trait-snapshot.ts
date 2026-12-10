/*
 * Черты темы, прочитанные обратно с <html>.
 *
 * Зачем: ThemeInitScript ставит data-атрибуты черт ДО гидратации, а
 * провайдер узнаёт сохранённую схему только в эффекте после неё. Хук,
 * читающий черты из провайдера, первые кадры рендерил разметку классической
 * схемы (радио, «Отмена», карточки) и потом перескакивал. Читая dataset,
 * хук знает черты сразу — тем же источником, что и CSS.
 *
 * Модуль без DOM: функции принимают dataset, их можно проверить в node.
 */
import {
    CHECKLIST_CHOICE_VIEWS,
    CHECKLIST_CHOICE_VIEW_DATASET_KEY,
    DEFAULT_THEME_TRAITS,
    PLAN_TYPE_VIEWS,
    PLAN_TYPE_VIEW_DATASET_KEY,
    THEME_TRAIT_DATASET_KEY,
    type ChecklistChoiceView,
    type PlanTypeView,
    type ThemeTraits,
} from './theme-traits';

type Dataset = Record<string, string | undefined>;

type BooleanTraitKey = keyof typeof THEME_TRAIT_DATASET_KEY;

const isPlanTypeView = (value: string | undefined): value is PlanTypeView =>
    (PLAN_TYPE_VIEWS as readonly string[]).indexOf(value ?? '') !== -1;

const isChecklistChoiceView = (
    value: string | undefined,
): value is ChecklistChoiceView =>
    (CHECKLIST_CHOICE_VIEWS as readonly string[]).indexOf(value ?? '') !== -1;

/** dataset <html> → черты. Обратная к themeTraitDataset. */
export const readThemeTraitDataset = (dataset: Dataset): ThemeTraits => {
    const traits: ThemeTraits = { ...DEFAULT_THEME_TRAITS };
    (Object.keys(THEME_TRAIT_DATASET_KEY) as BooleanTraitKey[]).forEach(
        key => {
            traits[key] = dataset[THEME_TRAIT_DATASET_KEY[key]] !== undefined;
        },
    );
    const view = dataset[PLAN_TYPE_VIEW_DATASET_KEY];
    if (isPlanTypeView(view)) traits.planTypeView = view;
    const choice = dataset[CHECKLIST_CHOICE_VIEW_DATASET_KEY];
    if (isChecklistChoiceView(choice)) traits.checklistChoiceView = choice;
    return traits;
};

/** Строка-отпечаток черт: равные черты — равная строка. */
const traitsKey = (traits: ThemeTraits): string =>
    (Object.keys(traits) as (keyof ThemeTraits)[])
        .map(key => `${key}:${String(traits[key])}`)
        .join('|');

/**
 * Снимок для useSyncExternalStore: тот же объект, пока черты не
 * поменялись (иначе React зациклится на «новом» значении каждый рендер).
 * У классических схем — сам DEFAULT_THEME_TRAITS.
 */
export const createTraitSnapshot = (
    readDataset: () => Dataset,
): (() => ThemeTraits) => {
    const defaultKey = traitsKey(DEFAULT_THEME_TRAITS);
    let cached: ThemeTraits = DEFAULT_THEME_TRAITS;
    let cachedKey = defaultKey;
    return () => {
        const next = readThemeTraitDataset(readDataset());
        const key = traitsKey(next);
        if (key !== cachedKey) {
            cachedKey = key;
            cached = key === defaultKey ? DEFAULT_THEME_TRAITS : next;
        }
        return cached;
    };
};

/** kebab-имена атрибутов черт — фильтр для MutationObserver. */
export const THEME_TRAIT_ATTRIBUTES: readonly string[] = [
    ...Object.values(THEME_TRAIT_DATASET_KEY),
    PLAN_TYPE_VIEW_DATASET_KEY,
    CHECKLIST_CHOICE_VIEW_DATASET_KEY,
].map(key => `data-${key.replace(/[A-Z]/g, ch => `-${ch.toLowerCase()}`)}`);
