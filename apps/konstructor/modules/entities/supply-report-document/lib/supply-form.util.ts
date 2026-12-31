import type { SupplyFormItem, SupplyFormRequest, SupplyFormSelectItem } from '../model/dto';
import { SUPPLY_TRIGGER_CODES } from '../model/types';

/** Область формы — те же перечисления, что в запросе состава формы. */
export interface SupplyFormScope {
    clientType: SupplyFormRequest['clientType'];
    contractType: SupplyFormRequest['contractType'];
    supplyType: SupplyFormRequest['supplyType'];
}

/** generated value — произвольный объект; у select это вариант {id, code, name, title} */
const isSelectItem = (value: unknown): value is SupplyFormSelectItem =>
    typeof value === 'object' && value !== null && 'code' in value && 'name' in value;

/** Значение select-поля — объект варианта; строка/null — не выбрано. */
export const selectValueOf = (item: SupplyFormItem): SupplyFormSelectItem | null =>
    isSelectItem(item.value) ? item.value : null;

/** Вариант select → значение поля (объектом, как ждёт бэк). */
export const selectItemToValue = (option: SupplyFormSelectItem | null): SupplyFormItem['value'] =>
    option ? { ...option } : null;

export const textValueOf = (item: SupplyFormItem): string =>
    typeof item.value === 'string' ? item.value : '';

const isTrigger = (code: string): boolean =>
    (SUPPLY_TRIGGER_CODES as readonly string[]).includes(code);

/** Группа открыта, пока её триггер («Создавался ли …») отвечает «Да»; группы без триггера в карте нет. */
const openTriggerGroups = (items: readonly SupplyFormItem[]): Map<string, boolean> => {
    const triggerOpen = new Map<string, boolean>();
    for (const item of items) {
        if (isTrigger(item.code) && item.component) {
            triggerOpen.set(item.component, selectValueOf(item)?.code === 'yes');
        }
    }
    return triggerOpen;
};

/** Зависимое поле группы с триггером: не сам триггер и не поле группы без триггера. */
const isDependent = (item: SupplyFormItem, triggerOpen: ReadonlyMap<string, boolean>): boolean =>
    Boolean(item.component) && !isTrigger(item.code) && triggerOpen.has(item.component as string);

/**
 * Какие поля формы показывать (легаси getSupplyData + reducDependComponentInputs):
 * активные, применимые к типу клиента; не-select — ещё и к договору/поставке;
 * зависимые поля группы (`component`) видны, пока триггер группы «Да».
 * Бэк отдаёт зависимые поля с isActive=false: легаси включало их при «Да», здесь
 * то же — собственный isActive зависимого поля не учитывается, решает триггер.
 */
export const visibleSupplyItems = (items: SupplyFormItem[], scope: SupplyFormScope): SupplyFormItem[] => {
    const triggerOpen = openTriggerGroups(items);
    return items
        .filter(item => item.isActive || isDependent(item, triggerOpen))
        .filter(item => !item.includes?.length || item.includes.includes(scope.clientType as never))
        .filter(item => {
            if (item.type === 'select') return true;
            const byContract = !item.contractType || item.contractType.includes(scope.contractType as never);
            const bySupply = !item.supplies || item.supplies.includes(scope.supplyType as never);
            return byContract && bySupply;
        })
        .filter(item => {
            if (!item.component || isTrigger(item.code) || !triggerOpen.has(item.component)) return true;
            return triggerOpen.get(item.component) === true;
        })
        .sort((a, b) => a.order - b.order);
};

/** Блок формы на экране: одиночное поле или вопрос-триггер с зависимыми полями под ним. */
export type SupplyFormBlock =
    | { kind: 'field'; item: SupplyFormItem }
    | { kind: 'group'; trigger: SupplyFormItem; dependents: SupplyFormItem[] };

/**
 * Видимые поля → блоки экрана. Зависимые поля группы («Создавался ли Договор» →
 * файл, номер, результат) уходят под свой триггер и в основном порядке не
 * повторяются; порядок блоков и порядок внутри группы — по `order` бэка. Закрытая
 * группа («Нет») — триггер без зависимых; зависимое поле без видимого триггера
 * остаётся обычным полем.
 */
export const groupSupplyItems = (visible: readonly SupplyFormItem[]): SupplyFormBlock[] => {
    const triggers = new Set(
        visible.filter(item => isTrigger(item.code) && item.component).map(item => item.component as string),
    );
    const belongsToTrigger = (item: SupplyFormItem): boolean =>
        !isTrigger(item.code) && Boolean(item.component) && triggers.has(item.component as string);

    return visible.flatMap((item): SupplyFormBlock[] => {
        if (belongsToTrigger(item)) return [];
        if (!isTrigger(item.code) || !item.component) return [{ kind: 'field', item }];
        return [
            {
                kind: 'group',
                trigger: item,
                dependents: visible.filter(other => belongsToTrigger(other) && other.component === item.component),
            },
        ];
    });
};

/** У договора и у счёта поле называется одинаково — «Дата и номер». */
const NUMBER_OWNER: Readonly<Record<string, string>> = { contract_number: 'договора', invoice_number: 'счёта' };

/** Подпись поля там, где его блока рядом нет: в списке недостающего и в подсказке о сохранении. */
export const supplyItemLabel = ({ code, name }: SupplyFormItem): string =>
    NUMBER_OWNER[code] ? `${name} ${NUMBER_OWNER[code]}` : name;

/** Подписи обязательных видимых полей без значения. */
export const missingSupplyFields = (visible: SupplyFormItem[], files: Record<string, unknown>): string[] =>
    visible
        .filter(item => item.isRequired)
        .filter(item => {
            if (item.type === 'select') return !selectValueOf(item);
            if (item.type === 'file') return !files[item.code] && !item.value;
            return !textValueOf(item).trim();
        })
        .map(supplyItemLabel);

/** Дефолты формы с бэка приходят готовыми; select без значения — первый вариант «нет». */
export const withSelectDefaults = (items: SupplyFormItem[]): SupplyFormItem[] =>
    items.map(item => {
        if (item.type !== 'select' || selectValueOf(item) || !item.items?.length) return item;
        return { ...item, value: selectItemToValue(item.items[0] ?? null) };
    });
