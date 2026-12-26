/**
 * Ссылка меню, которая открыта на этом адресе.
 *
 * Подходит ссылка, равная адресу, и ссылка, под которой он лежит (сравнение по
 * сегменту: подстрока открывала `/contract` и на `/contract-template`). Когда
 * подходят несколько, выигрывает самая длинная: на `/portal/1/provider/images`
 * это «Печати, подписи и логотипы», а не «Поставщики» с `/portal/1/provider`.
 * null, если не подходит ни одна.
 */
export function resolveActiveHref(
    hrefs: readonly string[],
    pathname: string | null,
): string | null {
    if (!pathname) return null;
    let active: string | null = null;
    for (const href of hrefs) {
        const matches = pathname === href || pathname.startsWith(`${href}/`);
        if (matches && (active === null || href.length > active.length)) {
            active = href;
        }
    }
    return active;
}
