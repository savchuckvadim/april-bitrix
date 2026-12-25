/** Группа бокового меню: заголовок (null — без заголовка) и её пункты. */
export interface SidebarGroup<T> {
    title: string | null;
    items: T[];
}

/**
 * Пункты бокового меню, разбитые на группы для показа.
 *
 * Порядок пунктов сохраняется: группа — это идущие подряд пункты с одним
 * `group`. Пункты без `group` (или с пустым) идут без заголовка.
 */
export function groupSidebarItems<T extends { group?: string }>(
    items: readonly T[],
): SidebarGroup<T>[] {
    const groups: SidebarGroup<T>[] = [];
    for (const item of items) {
        const title = item.group || null;
        const last = groups[groups.length - 1];
        if (last && last.title === title) last.items.push(item);
        else groups.push({ title, items: [item] });
    }
    return groups;
}
