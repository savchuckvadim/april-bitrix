import type { SavedFilterAnswer } from '@/modules/entities/report/lib/api/saved-filter.types';
import type {
    Filter,
    FilterInnerCode,
} from '@/modules/entities/report/model/types/report/report-type';
import { hasSameItems } from './same-items.util';

/**
 * Колонки, с которыми открывается отчёт: из сохранённого фильтра (сервер уже
 * подставил набор портала тем, кто не выбирал сам), а без фильтра — набор
 * портала. null — ни того ни другого, видны все.
 */
export const startActionsOf = ({
    filter,
    defaultActions,
}: SavedFilterAnswer): FilterInnerCode[] | null => {
    if (filter) return filter.actions as FilterInnerCode[];
    return defaultActions.length ? defaultActions : null;
};

/**
 * Совпадают ли выбранные колонки с набором портала — тогда фильтр сохраняется
 * с отметкой «колонки как у портала», и новый набор портала дойдёт до
 * сотрудника сам. Пустой набор — «все колонки».
 *
 * Сравниваются только колонки, которые есть в отчёте: выключенный показатель
 * в наборе портала личным выбором не делает. Список колонок ещё не загружен —
 * наборы сравниваются как есть.
 */
export const isPortalColumnsSet = (
    chosen: readonly string[],
    portal: readonly string[],
    items: readonly Pick<Filter, 'innerCode'>[],
): boolean => {
    if (!items.length) return hasSameItems(chosen, portal);
    const all: string[] = items.map(item => item.innerCode);
    const visible = (codes: readonly string[]): string[] =>
        codes.length ? all.filter(code => codes.includes(code)) : all;
    return hasSameItems(visible(chosen), visible(portal));
};
