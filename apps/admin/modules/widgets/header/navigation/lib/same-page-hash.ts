/**
 * Якорь ссылки (`#раздел`), если она ведёт на уже открытую страницу; иначе
 * null.
 *
 * Нужен, потому что Next меняет якорь через `pushState`, а он не вызывает
 * `hashchange`: страница, которая слушает якорь (`useLocationHash`), о
 * переходе внутри себя не узнаёт.
 */
export const samePageHash = (
    href: string,
    pathname: string | null,
): string | null => {
    const at = href.indexOf('#');
    if (at < 0 || at === href.length - 1) return null;
    return href.slice(0, at) === pathname ? href.slice(at) : null;
};
