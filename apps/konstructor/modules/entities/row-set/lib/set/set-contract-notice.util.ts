import { isCompatible, resolveSupply, supplyKindTitle, type Catalog } from '../../../catalog';
import type { KRow, RowSet } from '../../model/types';
import { refsRebuildFailureOf, type RefsRebuildFailure, type RowRefsPatch } from '../row/rebuild-row-refs.util';
import type { RowContractChange, SetRowsChangeOk } from './set-change.util';
import { garantRows, upsertRow } from './set-ops.util';
import type { RowSetContext } from './sync-set.util';

/**
 * Отчего товар сменил договор: выбран в мастере, подставлен под поставку,
 * комплект, параметры сборки или взят общим для всех товаров набора.
 */
export type ContractChangeCause = 'contract' | 'supply' | 'complect' | 'params' | 'common';

/** Причина для правки в карточке: договор там не выбирается, его тянет комплект или поставка */
export const contractChangeCauseOf = (next: Pick<RowRefsPatch, 'complectCode' | 'supplyCode'>): ContractChangeCause =>
    next.complectCode ? 'complect' : 'supply';

const CASCADE_REASON: Record<Exclude<ContractChangeCause, 'contract'>, string> = {
    supply: 'прежний не подходит к этой поставке',
    complect: 'прежний не подходит к этому комплекту',
    params: 'прежний не подходит к выбранной линейке и виду доступа',
    common: 'этот договор подходит всем товарам набора',
};

/** Хвост сообщения: договор (и количество 1, если оно стало другим) теперь у всех товаров набора */
export const setWideContractTail = (change: Pick<RowContractChange, 'quantityReset'>): string =>
    change.quantityReset
        ? 'Договор и количество общие для набора: у всех товаров набора теперь этот договор и количество 1'
        : 'Договор общий для набора: у всех товаров набора теперь этот договор';

/**
 * Сообщение о новом договоре товара. Сменился договор всего набора: об этом
 * хвост, и о количестве, если оно стало 1 (quantityAfterContractChange).
 */
export const contractChangeNotice = (
    catalog: Catalog,
    change: RowContractChange,
    cause: ContractChangeCause,
): string => {
    const head = contractChangeHead(catalog, change.code, cause);
    return change.setWide ? `${head}. ${setWideContractTail(change)}` : head;
};

/** «Тип договора изменён на «…»» с причиной */
const contractChangeHead = (catalog: Catalog, code: string, cause: ContractChangeCause): string => {
    const name = catalog.contracts.byCode[code]?.name ?? code;
    return cause === 'contract'
        ? `Тип договора изменён на «${name}»`
        : `Тип договора изменён на «${name}»: ${CASCADE_REASON[cause]}`;
};

const supplyNameOf = (catalog: Catalog, code: string): string => resolveSupply(catalog, code)?.name ?? code;

const kindOf = (catalog: Catalog, supplyCode: string) => resolveSupply(catalog, supplyCode)?.type ?? null;

/**
 * Товар набора однозначно: комплект в кавычках, а если в наборе есть ещё товар
 * того же комплекта — с пометкой «главный» или с его поставкой. Иначе менеджер
 * примет отказ из-за соседнего товара за отказ своей правки. qualifier 'role':
 * поставку сообщение называет само, товару при главном двойнике хватит
 * «дополнительный».
 */
export const rowLabelInSet = (
    catalog: Catalog,
    set: RowSet,
    row: KRow,
    qualifier: 'supply' | 'role' = 'supply',
): string => {
    const title = catalog.complects.byCode[row.refs.complectCode ?? '']?.title ?? row.names.name;
    const twins = garantRows(set).filter(
        item => item.key !== row.key && item.refs.complectCode === row.refs.complectCode,
    );
    if (!twins.length) return `«${title}»`;
    if (row.role === 'main') return `«${title}» (главный)`;
    if (qualifier === 'role' && twins.some(item => item.role === 'main')) return `«${title}» (дополнительный)`;
    return `«${title}» (${supplyNameOf(catalog, row.refs.supplyCode)})`;
};

/** Несколько товаров через запятую */
export const rowLabelsInSet = (catalog: Catalog, set: RowSet, rows: KRow[]): string =>
    rows.map(row => rowLabelInSet(catalog, set, row)).join(', ');

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * Причина отказа сборки после «у «товар» с поставкой «…»»: про цену без
 * повтора слова «поставка», остальное как есть.
 */
export const reasonAfterSupply = (failure: RefsRebuildFailure): string =>
    failure.isPrice ? 'нет цены в прайсе каталога для этого региона' : lowerFirst(failure.reason);

/**
 * Где меняется вид доступа набора: у «Основного» — на шаге «Параметры», у
 * набора «Для сравнения» — у его первого товара.
 */
export const accessKindHint = (set: RowSet): string =>
    set.kind === 'general'
        ? 'Вид доступа меняется у всего набора на шаге «Параметры»'
        : 'Вид доступа общий для набора: смените его у первого товара набора';

export interface SetContractFailure {
    /** Товар, у которого договор набора не собрался */
    failedRow: KRow;
    contractCode: string;
    /** Товар, чья правка потянула договор (карточка, ОД, мастер, ведущий товар); нет — договор выбран у набора */
    changedRow?: KRow;
    /** Этот товар до правки: договор и вид доступа, с которых он ушёл; нет — новый товар */
    previousRow?: KRow | null;
}

/**
 * Отказ договора набора: набор остаётся прежним целиком. Сообщение всегда
 * начинается с «Договор общий для набора» и называет товар однозначно
 * (rowLabelInSet). Правка сменила вид доступа товара (вид до и после правки
 * разный), и прежнего договора у новой поставки нет: подсказка, где меняется
 * вид доступа набора (accessKindHint).
 */
export const setContractFailureMessage = (
    catalog: Catalog,
    context: RowSetContext,
    set: RowSet,
    failure: SetContractFailure,
): string => {
    const { failedRow, contractCode, changedRow, previousRow } = failure;
    const staged = changedRow
        ? { ...set, rows: [...set.rows.filter(row => row.key !== changedRow.key), changedRow] }
        : set;
    const contract = catalog.contracts.byCode[contractCode];
    if (!contract) return `Договор общий для набора: договора «${contractCode}» нет в каталоге портала`;
    const complect = catalog.complects.byCode[failedRow.refs.complectCode ?? ''];
    const failedSupply = failedRow.refs.supplyCode;
    const incompatible = complect ? !isCompatible(catalog, complect.type, failedSupply, contractCode) : false;
    if (!incompatible) {
        const { reason } = refsRebuildFailureOf(catalog, context, failedRow, { contractCode });
        return `Договор общий для набора: у ${rowLabelInSet(catalog, staged, failedRow)} договор «${contract.name}» не собирается: ${lowerFirst(reason)}`;
    }
    // дальше сообщения сами называют поставку товара
    const failedLabel = rowLabelInSet(catalog, staged, failedRow, 'role');
    const previous = previousRow ? catalog.contracts.byCode[previousRow.refs.contractCode] : undefined;
    if (changedRow && previousRow && previous && previous.code !== contractCode) {
        const changedLabel = rowLabelInSet(catalog, staged, changedRow, 'role');
        const changedSupply = changedRow.refs.supplyCode;
        const head = `Договор общий для набора: у ${changedLabel} с поставкой «${supplyNameOf(catalog, changedSupply)}» нет договора «${previous.name}»`;
        const isKindChange = kindOf(catalog, previousRow.refs.supplyCode) !== kindOf(catalog, changedSupply);
        return isKindChange
            ? `${head}. ${accessKindHint(set)}`
            : `${head}, договор «${contract.name}» не подходит к поставке «${supplyNameOf(catalog, failedSupply)}» у ${failedLabel}`;
    }
    return `Договор общий для набора: у ${failedLabel} с поставкой «${supplyNameOf(catalog, failedSupply)}» нет договора «${contract.name}»`;
};

/**
 * Уведомление после правки набора: вид доступа (если другие товары
 * переведены на вид ведущего, и у кого число ОД стало другим) и договор.
 * contractAlways: о договоре говорить, даже если он сменился у одного товара
 * (ОД главного товара: договор на том экране не виден). null — сообщать нечего.
 */
export const setChangeNotice = (
    catalog: Catalog,
    set: RowSet,
    change: SetRowsChangeOk,
    cause: ContractChangeCause,
    options: { contractAlways?: boolean } = {},
): string | null => {
    const parts: string[] = [];
    // набор после правки: подписи товаров по их новым поставкам
    const staged = change.rows.reduce((acc, row) => upsertRow(acc, row), set);
    if (change.access) {
        const scope = set.kind === 'general' ? 'основного набора' : 'набора';
        parts.push(`Вид доступа «${supplyKindTitle(change.access.kind)}» теперь у всех товаров ${scope}`);
        if (change.access.odChanged.length) {
            parts.push(
                `Поставки с прежним числом доступов нет у ${rowLabelsInSet(catalog, staged, change.access.odChanged)}: взята ближайшая по числу доступов`,
            );
        }
    }
    const { contract, quantityAligned } = change;
    if (contract && (contract.setWide || options.contractAlways)) {
        parts.push(contractChangeNotice(catalog, contract, change.commonContract ? 'common' : cause));
    }
    // выравнивание по ведущему: количество общее, у этих товаров оно стало как у ведущего
    if (quantityAligned && !contract?.quantityReset) {
        const leadWord = set.kind === 'general' ? 'главного товара' : 'первого товара';
        parts.push(
            `Количество общее для набора: у ${rowLabelsInSet(catalog, staged, quantityAligned.rows)} количество как у ${leadWord}: ${quantityAligned.quantity}`,
        );
    }
    return parts.length ? parts.join('. ') : null;
};
