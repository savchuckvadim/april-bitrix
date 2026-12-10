export { AprilThemeProvider, ColorSchemes, UIScales } from './provider/Theme';
export type { ColorScheme, UIScale } from './provider/Theme';

export { ThemeToggler } from './components/ThemeToggler';
export { ScaleToggler } from './components/ScaleToggler';
export { ThemeTogglePanel } from './components/ThemeTogglePanel';
export { ThemeInitScript } from './components/ThemeInitScript';
export { useColorScheme } from './hook/useColorScheme';
export { useUIScale } from './hook/useUIScale';

// Правило выбора стороны для раскрытия палитры — чистая функция, вынесена
// наружу ради теста: панель не должна уезжать за край окна.
export {
    PICKER_PANEL_WIDTH_PX,
    PICKER_VIEWPORT_PADDING_PX,
    resolvePickerSide,
} from './model/picker-side';
export type { PickerSide } from './model/picker-side';

// Черты темы — флаги поведения интерфейса по схеме (группа «Новые»).
export { useThemeTraits } from './hook/useThemeTraits';
export {
    DEFAULT_THEME_TRAITS,
    PLAN_TYPE_VIEWS,
    THEME_TRAITS,
    getThemeTraits,
} from './model/theme-traits';
export type { PlanTypeView, ThemeTraits } from './model/theme-traits';
export {
    COLOR_SCHEME_GROUPS,
    COLOR_SCHEME_LABEL,
    COLOR_SCHEME_SUBGROUP_LABEL,
} from './model/scheme-catalog';
export type {
    ColorSchemeGroup,
    ColorSchemeGroupId,
    ColorSchemeSubgroup,
    ColorSchemeSubgroupId,
} from './model/scheme-catalog';

// Режимы схем: «Чёрная» — только тёмная, «Социопат» открывается тёмной.
export {
    SCHEME_MODE_POLICY,
    forcedSchemeMode,
    preferredSchemeMode,
    resolveSchemeMode,
} from './model/scheme-modes';
export type { SchemeModePolicy, ThemeMode } from './model/scheme-modes';
