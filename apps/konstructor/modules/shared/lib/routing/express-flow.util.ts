import { ROUTE_KONSTRUCTOR, type FlowRoute } from './routes';

type Pending = 'idle' | 'loading';

/** Что известно о сохранённой сборке сделки: слепок, варианты комплекта, идущие сохранения. */
export interface SavedBuildInput {
    /** Сделка открыта; без неё (компания) слепок и варианты не читаются: сохранённой сборки быть не может */
    hasDeal: boolean;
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
 * упала) — сборка может быть: экспресс-счёт перезаписал бы её. Без сделки
 * (компания) сборки нет, пока сделку не создают: идущее или упавшее создание
 * сделки — тоже неизвестность.
 */
export const hasNoSavedBuild = (input: SavedBuildInput): boolean => {
    if (input.isSaving || input.isSaveFailed) return false;
    if (!input.hasDeal) return true;
    return (
        input.snapshot === 'none' &&
        !input.snapshotSaved &&
        input.portal === 'succeeded' &&
        input.variantRecordsCount === 0 &&
        (!input.hasVariantSmart || input.variants === 'ready')
    );
};

export interface ExpressStartInput extends SavedBuildInput {
    /** Настройки приложения портала (в них «Счета в конструкторе») */
    settings: Pending | 'ready' | 'error';
    /** Настройка портала «Счета в конструкторе» */
    invoicesEnabled: boolean;
    /**
     * Компания без сделки, и это известно точно: поиск её открытой сделки при
     * входе прошёл и сделки нет. Только тогда счёт выставляется в сделку, которую
     * создаст форма. Поиск упал или сделка не прочиталась — неизвестно, вторая
     * открытая сделка недопустима: экспресса из компании нет.
     */
    isCompanyDealAbsent: boolean;
    /** Экспресс-счёт уже начат плиткой и ещё не закончен (флаг в сторе) */
    isExpressActive: boolean;
}

/**
 * О сборке и счетах уже всё известно: настройки дочитаны, запись не идёт; в
 * сделке — ещё слепок, портал и варианты (если есть смарт). Без сделки слепок
 * и варианты не читаются никогда (`idle`): их не ждём. До этого решать рано.
 */
export const isExpressDecidable = (input: ExpressStartInput): boolean => {
    if (isPending(input.settings) || input.isSaving) return false;
    if (!input.hasDeal) return true;
    return (
        !isPending(input.snapshot) &&
        !isPending(input.portal) &&
        (!input.hasVariantSmart || !isPending(input.variants))
    );
};

/**
 * Плитка «Счёт» на старте: счета включены, открыта сделка или компания без
 * сделки, и экспресс-счёт уже идёт или сохранённой сборки нет. Строка в памяти
 * не важна: возврат с параметров на старт плитку не прячет.
 */
export const canStartExpressInvoice = (input: ExpressStartInput): boolean =>
    input.invoicesEnabled &&
    (input.hasDeal || input.isCompanyDealAbsent) &&
    (input.isExpressActive || hasNoSavedBuild(input));

/** Решение на входе в /express/*: ждать, остаться, начать экспресс-счёт или увести. */
export type ExpressEntry = 'wait' | 'stay' | 'start' | ROUTE_KONSTRUCTOR.PRICES | ROUTE_KONSTRUCTOR.START;

export interface ExpressEntryInput extends ExpressStartInput {
    hasMainRow: boolean;
}

/**
 * Вход на экраны экспресс-счёта. Нет сделки, и отсутствие открытой сделки у
 * компании не подтверждено поиском — на старт сразу.
 * Экспресс начат — остаёмся. Пока что-то дочитывается или пишется — ждём.
 * Компания без сделки: экспресс начинается (сделку создаст форма). Экспресс можно начать
 * (адрес открыт без плитки: «Назад / Вперёд» браузера, перезагрузка) —
 * начинаем. Нельзя (у сделки своя сборка, чтение или запись упали, счета
 * выключены): со строкой — на «Цены», без неё — на старт, иначе «Далее: Счёт»
 * поменял бы восстановленную сделку.
 */
export const expressEntry = (input: ExpressEntryInput): ExpressEntry => {
    if (!input.hasDeal && !input.isCompanyDealAbsent) return ROUTE_KONSTRUCTOR.START;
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

/**
 * Шаг «Счёт» экспресс-счёта закрыт без счетов портала и без сделки и компании:
 * счёт не к чему привязать. Компания без сделки шаг открывает: форма создаст сделку.
 */
export const expressLockedSteps = ({
    invoicesEnabled,
    hasDeal,
    isCompanyDealAbsent,
}: Pick<ExpressStartInput, 'invoicesEnabled' | 'hasDeal' | 'isCompanyDealAbsent'>): readonly FlowRoute[] =>
    invoicesEnabled && (hasDeal || isCompanyDealAbsent) ? NO_LOCKS : INVOICE_LOCKED;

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
