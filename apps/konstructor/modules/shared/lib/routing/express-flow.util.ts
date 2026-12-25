import { ROUTE_KONSTRUCTOR, type FlowRoute } from './routes';

type Pending = 'idle' | 'loading';

/** Что известно о сохранённой сборке сделки: слепок, варианты комплекта, идущие сохранения. */
export interface SavedBuildInput {
    /** Восстановление слепка сделки на входе */
    snapshot: Pending | 'restored' | 'none' | 'error';
    /** Слепок записан в этой сессии (статус восстановления после записи не меняется) */
    snapshotSaved: boolean;
    /** Идёт запись: слепок сохраняется или сделка отправляется (фоновое «Домой», «Далее») */
    isSaving: boolean;
    /** Последняя запись упала (слепок или отправка сделки): дошла ли сборка до сделки, неизвестно */
    isSaveFailed: boolean;
    /** Портал (по нему видно, есть ли смарт вариантов) */
    portal: Pending | 'succeeded' | 'failed';
    /** На портале есть смарт «Варианты комплекта»; верно, только когда портал загружен */
    hasVariantSmart: boolean;
    /** Список вариантов сделки */
    variants: Pending | 'ready' | 'error';
    variantRecordsCount: number;
}

const isPending = (status: string): boolean => status === 'idle' || status === 'loading';

/**
 * У сделки нет сохранённой сборки: слепка нет и в этой сессии он не записан,
 * не пишется и запись не падала, портал загружен, вариантов нет, все чтения
 * прошли без ошибки. Неизвестность (чтение не дошло или упало, запись идёт или
 * упала) — сборка может быть: экспресс-счёт перезаписал бы её.
 */
export const hasNoSavedBuild = (input: SavedBuildInput): boolean =>
    input.snapshot === 'none' &&
    !input.snapshotSaved &&
    !input.isSaving &&
    !input.isSaveFailed &&
    input.portal === 'succeeded' &&
    input.variantRecordsCount === 0 &&
    (!input.hasVariantSmart || input.variants === 'ready');

export interface ExpressStartInput extends SavedBuildInput {
    /** Настройки приложения портала (в них «Счета в конструкторе») */
    settings: Pending | 'ready' | 'error';
    /** Настройка портала «Счета в конструкторе» */
    invoicesEnabled: boolean;
    hasDeal: boolean;
    /** Экспресс-счёт уже начат плиткой и ещё не закончен (флаг в сторе) */
    isExpressActive: boolean;
}

/**
 * О сборке и счетах уже всё известно: слепок, портал, варианты (если есть смарт)
 * и настройки дочитаны, запись не идёт. До этого решать про экспресс рано.
 */
export const isExpressDecidable = (input: ExpressStartInput): boolean =>
    !isPending(input.snapshot) &&
    !isPending(input.portal) &&
    !isPending(input.settings) &&
    (!input.hasVariantSmart || !isPending(input.variants)) &&
    !input.isSaving;

/**
 * Плитка «Счёт» на старте: счета включены, сделка открыта, и экспресс-счёт уже
 * идёт или у сделки нет сохранённой сборки. Строка в памяти не важна: возврат
 * с параметров на старт плитку не прячет.
 */
export const canStartExpressInvoice = (input: ExpressStartInput): boolean =>
    input.invoicesEnabled && input.hasDeal && (input.isExpressActive || hasNoSavedBuild(input));

/** Решение на входе в /express/*: ждать, остаться, начать экспресс-счёт или увести. */
export type ExpressEntry = 'wait' | 'stay' | 'start' | ROUTE_KONSTRUCTOR.PRICES | ROUTE_KONSTRUCTOR.START;

export interface ExpressEntryInput extends ExpressStartInput {
    hasMainRow: boolean;
}

/**
 * Вход на экраны экспресс-счёта. Сделки нет — на старт сразу. Экспресс начат —
 * остаёмся. Пока что-то дочитывается или пишется — ждём. Экспресс можно начать
 * (адрес открыт без плитки: «Назад / Вперёд» браузера, перезагрузка) —
 * начинаем. Нельзя (у сделки своя сборка, чтение или запись упали, счета
 * выключены): со строкой — на «Цены», без неё — на старт, иначе «Далее: Счёт»
 * поменял бы восстановленную сделку.
 */
export const expressEntry = (input: ExpressEntryInput): ExpressEntry => {
    if (!input.hasDeal) return ROUTE_KONSTRUCTOR.START;
    if (input.isExpressActive) return 'stay';
    if (!isExpressDecidable(input)) return 'wait';
    if (canStartExpressInvoice(input)) return 'start';
    return input.hasMainRow ? ROUTE_KONSTRUCTOR.PRICES : ROUTE_KONSTRUCTOR.START;
};

/** Что сделать с решением входа: оно снимается один раз и потом не пересматривается. */
export type ExpressEntryStep = 'none' | 'decide' | 'start' | ROUTE_KONSTRUCTOR.PRICES | ROUTE_KONSTRUCTOR.START;

/**
 * Шаг защиты входа. Решение уже снято — ничего (после выданного счёта флаг
 * снят, а экран итога на /express/invoice уводить нельзя). 'stay' — снять
 * решение; 'start' — поставить флаг (решение снимется следующим шагом, когда
 * флаг виден экранам); уйти — увести; 'wait' — ничего.
 */
export const expressEntryStep = (isDecided: boolean, entry: ExpressEntry): ExpressEntryStep => {
    if (isDecided || entry === 'wait') return 'none';
    if (entry === 'stay') return 'decide';
    return entry;
};

const NO_LOCKS: readonly FlowRoute[] = [];
const INVOICE_LOCKED: readonly FlowRoute[] = [ROUTE_KONSTRUCTOR.EXPRESS_INVOICE];

/** Шаг «Счёт» экспресс-счёта закрыт без сделки и без счетов портала: счёт не к чему привязать. */
export const expressLockedSteps = ({
    invoicesEnabled,
    hasDeal,
}: Pick<ExpressStartInput, 'invoicesEnabled' | 'hasDeal'>): readonly FlowRoute[] =>
    invoicesEnabled && hasDeal ? NO_LOCKS : INVOICE_LOCKED;

/**
 * Клик по шагу «Счёт» со страницы параметров — то же, что «Далее: Счёт»:
 * сначала параметры применяются, не применились — остаёмся.
 */
export const isExpressApplyStep = (current: FlowRoute | null, target: FlowRoute): boolean =>
    current === ROUTE_KONSTRUCTOR.EXPRESS_PARAMS && target === ROUTE_KONSTRUCTOR.EXPRESS_INVOICE;

export interface FullBuildInput {
    /** С какого шага экспресс-счёта уходят */
    from: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS | ROUTE_KONSTRUCTOR.EXPRESS_INVOICE;
    /** Главная строка собрана (на шаге «Параметры» — после применения параметров) */
    hasMainRow: boolean;
}

/**
 * «К полной сборке»: с параметров — на «Комплект» (строка только что собрана по
 * параметрам, комплект и наполнение ещё не выбраны), со счёта — на «Цены»
 * (строка уже собрана в таблице цен). Без главной строки — на «Параметры»
 * полного потока (черновик параметров переходит туда же).
 */
export const fullBuildRoute = ({ from, hasMainRow }: FullBuildInput): FlowRoute => {
    if (!hasMainRow) return ROUTE_KONSTRUCTOR.PARAMS;
    return from === ROUTE_KONSTRUCTOR.EXPRESS_PARAMS ? ROUTE_KONSTRUCTOR.COMPLECT : ROUTE_KONSTRUCTOR.PRICES;
};

/**
 * «К полной сборке» с параметров экспресс-счёта: куда идти и передать ли
 * черновик. Применился — строка уже несёт параметры, черновик не нужен; нет —
 * он уходит экрану параметров полного потока.
 */
export const fullBuildFromParams = <Draft>(
    isApplied: boolean,
    draft: Draft,
): { route: FlowRoute; draft: Draft | null } => ({
    route: fullBuildRoute({ from: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS, hasMainRow: isApplied }),
    draft: isApplied ? null : draft,
});
