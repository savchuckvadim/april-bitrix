/*
 * Черты темы — флаги поведения интерфейса, привязанные к цветовой схеме.
 *
 * Классические схемы меняют только цвета. Схемы группы «Новые» меняют ещё и
 * поведение: без рамок, без цветной кромки, другой выбор типа звонка, тихая
 * шапка и т. п. Всё это задаётся ЗДЕСЬ, одним реестром: компоненты не
 * спрашивают «какая сейчас схема», они спрашивают «включена ли черта».
 *
 * Читают черты двумя путями:
 *  · JS — хук useThemeTraits() (то, что меняет разметку: кнопки, таблица);
 *  · CSS — data-атрибуты на <html> (рамки, кромки, фон фрейма). Их ставит
 *    ThemeInitScript до гидратации (без мигания) и провайдер при смене схемы.
 *    CSS-путь работает в любом приложении, даже не знающем о хуке.
 *
 * Модуль серверный (без 'use client'): его читает инлайн-скрипт инициализации.
 */
import type { ColorScheme } from './color-schemes';

/** Как выбирают тип планируемого звонка. */
export type PlanTypeView = 'radio' | 'buttons' | 'select';

export const PLAN_TYPE_VIEWS = ['radio', 'buttons', 'select'] as const;

/**
 * Как выбирают несколько вариантов справочника в чек-листе (причина
 * доработки, возражения): чипами — все варианты видны сразу, или
 * выпадающим списком — компактно, варианты спрятаны до раскрытия.
 */
export type ChecklistChoiceView = 'chips' | 'select';

export const CHECKLIST_CHOICE_VIEWS = ['chips', 'select'] as const;

export interface ThemeTraits {
    /** У карточек нет рамок — отделение заливкой и пространством. */
    flatCards: boolean;
    /** Нет широкой цветной левой кромки в цвет события. */
    noAccentEdge: boolean;
    /** Выбор типа планируемого звонка. */
    planTypeView: PlanTypeView;
    /**
     * Многозначный справочник чек-листа. CSS она не нужна, но атрибут на
     * <html> есть: useThemeTraits читает черты оттуда (без мигания).
     */
    checklistChoiceView: ChecklistChoiceView;
    /** В шапке нет цветных бейджей: счётчики скрыты, предупреждения нейтральны. */
    quietHeader: boolean;
    /** Во вкладке карточки (small display) задачи всегда таблицей. */
    listAlwaysTable: boolean;
    /** Нет «Отмены» (её роль у «Назад»), «Отправить» — на всю ширину. */
    singleSubmit: boolean;
    /** Масштаб по умолчанию на ступень крупнее (без явного выбора пользователя). */
    fontBoost: boolean;
    /** Фон приложения сливается с фоном карточки Битрикса, у фрейма нет рамки. */
    hostSeamless: boolean;
    /**
     * Слияние с карточкой мягкое: приложение, которое просит рамку
     * (HostFrame keepFrame), получает её, как у схем с hostSeamless выключенным.
     * Остальные приложения сливаются с карточкой, как раньше.
     */
    hostFrameOnRequest: boolean;
}

/** Поведение классических схем: всё как было до черт. */
export const DEFAULT_THEME_TRAITS: ThemeTraits = Object.freeze({
    flatCards: false,
    noAccentEdge: false,
    planTypeView: 'radio',
    checklistChoiceView: 'chips',
    quietHeader: false,
    listAlwaysTable: false,
    singleSubmit: false,
    fontBoost: false,
    hostSeamless: false,
    hostFrameOnRequest: false,
});

/** Подгруппа «как часть Битрикса»: включено всё. */
const HOST_TRAITS: Omit<ThemeTraits, 'planTypeView'> = {
    // Все новые схемы прячут варианты чек-листа в список (решение владельца
    // 10.12.2026 после просмотра: «причину доработки — в выпадающий селект»).
    checklistChoiceView: 'select',
    flatCards: true,
    noAccentEdge: true,
    quietHeader: true,
    listAlwaysTable: true,
    singleSubmit: true,
    fontBoost: true,
    hostSeamless: true,
    hostFrameOnRequest: false,
};

/**
 * Подгруппа «с пасхалками»: то же спокойное поведение, но у приложения свой
 * фон (в «Звонках» — картинка-призрак), поэтому с фоном карточки Битрикса
 * он не сливается: hostSeamless выключен.
 */
const EASTER_TRAITS: Omit<ThemeTraits, 'planTypeView'> = {
    ...HOST_TRAITS,
    hostSeamless: false,
};

/**
 * Черты каждой схемы. Record по ColorScheme: новая схема без строки здесь
 * не соберётся.
 *
 * Выбор типа звонка в группе «Новые» нарочно разный — так видны все три
 * варианта: крупные кнопки, выпадающий список и прежние радиокнопки.
 */
export const THEME_TRAITS: Record<ColorScheme, ThemeTraits> = {
    default: DEFAULT_THEME_TRAITS,
    blue: DEFAULT_THEME_TRAITS,
    violet: DEFAULT_THEME_TRAITS,
    pink: DEFAULT_THEME_TRAITS,
    green: DEFAULT_THEME_TRAITS,
    yellow: DEFAULT_THEME_TRAITS,
    orange: DEFAULT_THEME_TRAITS,
    red: DEFAULT_THEME_TRAITS,
    bx: DEFAULT_THEME_TRAITS,
    beige: DEFAULT_THEME_TRAITS,
    'explosive-pink': DEFAULT_THEME_TRAITS,
    air: DEFAULT_THEME_TRAITS,
    claude: DEFAULT_THEME_TRAITS,
    aurora: DEFAULT_THEME_TRAITS,
    bitrix: { ...HOST_TRAITS, planTypeView: 'buttons' },
    // «Белая» во вкладке карточки конструктора — скруглённой рамкой на фоне
    // Битрикса, как «Чёрная» (решение владельца 25.12.2026); «Звонки» и
    // «Сервис» по-прежнему сливаются с карточкой
    white: { ...HOST_TRAITS, planTypeView: 'select', hostFrameOnRequest: true },
    black: { ...EASTER_TRAITS, planTypeView: 'select' },
    sociopath: { ...EASTER_TRAITS, planTypeView: 'buttons' },
    coqueta: { ...EASTER_TRAITS, planTypeView: 'buttons' },
    mediterranean: { ...EASTER_TRAITS, planTypeView: 'radio' },
    cristal: { ...EASTER_TRAITS, planTypeView: 'select' },
};

export const getThemeTraits = (scheme: ColorScheme): ThemeTraits =>
    THEME_TRAITS[scheme] ?? DEFAULT_THEME_TRAITS;

/** Черты-перечисления пишутся в dataset значением, а не флагом. */
type BooleanTraitKey = Exclude<
    keyof ThemeTraits,
    'planTypeView' | 'checklistChoiceView'
>;

/**
 * Ключи dataset на <html> для булевых черт (camelCase → data-kebab-case):
 * flat → data-flat, noAccentEdge → data-no-accent-edge и т. д.
 * Атрибут есть — черта включена; значение пустое.
 */
export const THEME_TRAIT_DATASET_KEY: Record<BooleanTraitKey, string> = {
    flatCards: 'flat',
    noAccentEdge: 'noAccentEdge',
    quietHeader: 'quietHeader',
    listAlwaysTable: 'listAlwaysTable',
    singleSubmit: 'singleSubmit',
    fontBoost: 'fontBoost',
    hostSeamless: 'hostSeamless',
    hostFrameOnRequest: 'hostFrameOnRequest',
};

/** data-plan-type-view="buttons|select"; у radio атрибута нет. */
export const PLAN_TYPE_VIEW_DATASET_KEY = 'planTypeView';

/** data-checklist-choice-view="select"; у chips атрибута нет. */
export const CHECKLIST_CHOICE_VIEW_DATASET_KEY = 'checklistChoiceView';

/** Все ключи dataset, которыми управляют черты — для снятия при смене схемы. */
export const THEME_TRAIT_DATASET_KEYS: readonly string[] = [
    ...Object.values(THEME_TRAIT_DATASET_KEY),
    PLAN_TYPE_VIEW_DATASET_KEY,
    CHECKLIST_CHOICE_VIEW_DATASET_KEY,
];

/**
 * Черты → записи dataset. У классических схем — пустой объект: их <html>
 * остаётся ровно таким, каким был до черт.
 */
export const themeTraitDataset = (
    traits: ThemeTraits,
): Record<string, string> => {
    const dataset: Record<string, string> = {};
    (Object.keys(THEME_TRAIT_DATASET_KEY) as BooleanTraitKey[]).forEach(
        key => {
            if (traits[key]) dataset[THEME_TRAIT_DATASET_KEY[key]] = '';
        },
    );
    if (traits.planTypeView !== 'radio') {
        dataset[PLAN_TYPE_VIEW_DATASET_KEY] = traits.planTypeView;
    }
    if (traits.checklistChoiceView !== 'chips') {
        dataset[CHECKLIST_CHOICE_VIEW_DATASET_KEY] = traits.checklistChoiceView;
    }
    return dataset;
};

/** Минимум от элемента: только dataset — чтобы функцию можно было проверить без DOM. */
export interface DatasetTarget {
    dataset: Record<string, string | undefined>;
}

/** Снимает атрибуты прежней схемы и ставит атрибуты новой. */
export const applyThemeTraitDataset = (
    target: DatasetTarget,
    traits: ThemeTraits,
): void => {
    THEME_TRAIT_DATASET_KEYS.forEach(key => {
        delete target.dataset[key];
    });
    const next = themeTraitDataset(traits);
    Object.keys(next).forEach(key => {
        target.dataset[key] = next[key];
    });
};
