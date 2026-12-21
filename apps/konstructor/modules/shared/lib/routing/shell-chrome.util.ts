import { KONSTRUCTOR_ROUTE_PATH, ROUTE_KONSTRUCTOR } from './routes';

/** Насколько заметна полоса оболочки: полная, тонкая или нет совсем */
type ChromeMode = 'full' | 'slim' | 'hidden';

/** Что показывать из оболочки: шапку приложения и степпер шагов сборки */
export interface ShellChrome {
    header: ChromeMode;
    stepper: ChromeMode;
}

/**
 * Экраны, где всё внимание на кнопках и чекбоксах: во вкладке карточки при
 * ширине окна меньше lg шапка и степпер на них скрыты (в экране остаётся полоса «Назад / К сделке / Далее»).
 */
const FOCUS_ROUTES: readonly ROUTE_KONSTRUCTOR[] = [ROUTE_KONSTRUCTOR.COMPLECT];

const isUnder = (pathname: string, path: string): boolean =>
    pathname === path || pathname.startsWith(`${path}/`);

const isFocusRoute = (pathname: string): boolean =>
    FOCUS_ROUTES.some(route => isUnder(pathname, KONSTRUCTOR_ROUTE_PATH[route]));

/**
 * Решение оболочки. Вне вкладки карточки CRM ничего не меняется. Во вкладке:
 * шапка и степпер тонкие, а на экранах внимания (`FOCUS_ROUTES`) при окне уже
 * lg (`isNarrow`) скрыты. В широком окне вкладки колонка итога стоит рядом,
 * поэтому там экран внимания оставляет тонкие шапку и степпер.
 */
export const resolveShellChrome = (
    pathname: string,
    isSmall: boolean,
    isNarrow: boolean,
): ShellChrome => {
    if (!isSmall) return { header: 'full', stepper: 'full' };
    if (isNarrow && isFocusRoute(pathname)) return { header: 'hidden', stepper: 'hidden' };
    return { header: 'slim', stepper: 'slim' };
};
