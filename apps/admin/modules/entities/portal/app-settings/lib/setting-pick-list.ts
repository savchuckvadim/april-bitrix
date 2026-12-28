/**
 * Выбор значений настройки из живого списка портала — стадий воронки или
 * рабочих групп: порядок строк, отметки и пропавшие значения.
 */

/** Строка списка: `id` кладётся в настройку как есть. */
export interface PickItem {
    id: string;
    name: string;
}

/** На каком шаге список: ещё не просили, грузится, не прочитан, показан. */
export type PickListStatus = 'idle' | 'loading' | 'failed' | 'ready';

/** Подписи выбора: у стадий и у групп они свои. */
export interface PickListTexts {
    search: string;
    idle: string;
    loading: string;
    failed: string;
    ready: string;
    hidden: (count: number) => string;
    missing: string;
}

/**
 * «Готово» — только когда список пришёл. Запрос, который не ушёл (карточка
 * портала не прочиталась, домена нет), — тоже сбой: иначе пустой список
 * выдал бы все выбранные значения за удалённые.
 */
export const pickListStatusOf = (
    requested: boolean,
    loading: boolean,
    loaded: boolean,
): PickListStatus => {
    if (!requested) return 'idle';
    if (loading) return 'loading';
    return loaded ? 'ready' : 'failed';
};

/**
 * Строки для показа: сначала выбранные, затем остальные, совпавшие с поиском
 * по названию или коду (без учёта регистра). Выбранные видны всегда — иначе
 * снять отметку можно было бы, только угадав поиск.
 */
export const orderPickItems = <T extends PickItem>(
    items: readonly T[],
    selected: ReadonlySet<string>,
    query: string,
): T[] => {
    const needle = query.trim().toLowerCase();
    const matches = (item: T): boolean =>
        !needle ||
        item.name.toLowerCase().includes(needle) ||
        item.id.toLowerCase().includes(needle);
    const isSelected = (item: T): boolean => selected.has(item.id);
    return [
        ...items.filter(isSelected),
        ...items.filter(item => !isSelected(item) && matches(item)),
    ];
};

/**
 * Выбранные значения, которых в живом списке портала нет: стадию удалили,
 * группу закрыли. Показываются отдельно, чтобы их можно было снять, — молча
 * выбрасывать чужой выбор нельзя.
 */
export const missingPicks = (
    selected: readonly string[],
    items: readonly PickItem[],
): string[] => {
    const live = new Set(items.map(item => item.id));
    return selected.filter(id => !live.has(id));
};

/**
 * Значения после отметки. В одиночной настройке отметка ЗАМЕЩАЕТ прежнюю, а
 * не добавляется: иначе в значение попало бы «C97:A,C97:B», и потребитель
 * принял бы это за один несуществующий код.
 */
export const togglePick = (
    selected: readonly string[],
    id: string,
    isPicked: boolean,
    single: boolean,
): string[] => {
    if (!isPicked) return selected.filter(item => item !== id);
    return single ? [id] : [...new Set([...selected, id])];
};
