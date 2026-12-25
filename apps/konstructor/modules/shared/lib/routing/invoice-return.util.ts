import { ROUTE_KONSTRUCTOR } from './routes';
import {
    isExpressReturnPoint,
    isFlowReturnPoint,
    stepOfReturn,
    type InvoiceReturn,
    type ReturnPoint,
    type StepReturnPoint,
} from './return-point.util';

/** Куда ведёт «Назад», с каким источником и как подписана кнопка. */
export interface BackTarget {
    route: ReturnPoint;
    /** Источник для экрана назначения: вкладке «Счета» — шаг, с которого она была открыта */
    from: StepReturnPoint | null;
    label: string;
}

/** Подпись называет место, куда ведёт кнопка. */
const BACK_LABEL: Record<ReturnPoint, string> = {
    [ROUTE_KONSTRUCTOR.START]: 'К началу',
    [ROUTE_KONSTRUCTOR.PARAMS]: 'К параметрам',
    [ROUTE_KONSTRUCTOR.COMPLECT]: 'К комплекту',
    [ROUTE_KONSTRUCTOR.PRICES]: 'К ценам',
    [ROUTE_KONSTRUCTOR.DOCUMENT]: 'К документам',
    [ROUTE_KONSTRUCTOR.INVOICES]: 'К счетам',
    [ROUTE_KONSTRUCTOR.EXPRESS_PARAMS]: 'К экспресс-счёту',
    [ROUTE_KONSTRUCTOR.EXPRESS_INVOICE]: 'К экспресс-счёту',
};

export interface InvoiceIssueBackInput extends InvoiceReturn {
    /** Главная строка собрана сейчас */
    hasMainRow: boolean;
    /** Форма — второй шаг экспресс-счёта: «Назад» ведёт на его первый шаг */
    isExpressStep: boolean;
}

/**
 * «Назад» формы «Выставить счёт»: туда, откуда пришли (хаб документов, вкладка
 * «Счета» со своим шагом, старт). Без источника — к документам, если главная
 * строка собрана, иначе на старт. У экспресс-счёта — на его шаг «Параметры».
 */
export const invoiceIssueBack = ({ from, back, hasMainRow, isExpressStep }: InvoiceIssueBackInput): BackTarget => {
    if (isExpressStep) {
        return { route: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS, from: null, label: BACK_LABEL[ROUTE_KONSTRUCTOR.PARAMS] };
    }
    const route = from ?? (hasMainRow ? ROUTE_KONSTRUCTOR.DOCUMENT : ROUTE_KONSTRUCTOR.START);
    return { route, from: route === ROUTE_KONSTRUCTOR.INVOICES ? back : null, label: BACK_LABEL[route] };
};

export interface InvoicesBackInput {
    from: ReturnPoint | null;
    hasMainRow: boolean;
    /** Экспресс-счёт идёт: вкладка, открытая с его шага, возвращает туда же */
    isExpressActive: boolean;
}

/**
 * «Назад» вкладки «Счета»: открыта с шага идущего экспресс-счёта — «К
 * экспресс-счёту» на этот шаг (экспресс продолжается). Иначе со сборкой —
 * «К сборке» на шаг полного потока, откуда пришли (без шага — на «Цены»);
 * без сборки — на старт.
 */
export const invoicesBack = ({ from, hasMainRow, isExpressActive }: InvoicesBackInput): BackTarget => {
    if (isExpressActive && isExpressReturnPoint(from)) return { route: from, from: null, label: BACK_LABEL[from] };
    if (!hasMainRow) return { route: ROUTE_KONSTRUCTOR.START, from: null, label: BACK_LABEL[ROUTE_KONSTRUCTOR.START] };
    return { route: isFlowReturnPoint(from) ? from : ROUTE_KONSTRUCTOR.PRICES, from: null, label: 'К сборке' };
};

/**
 * Источник, с которым форма уводит во вкладку «Счета» (после выдачи и по «К
 * счетам»): исходный шаг сохраняется, в том числе пришедший сквозь форму из
 * вкладки, чтобы её «Назад» вела туда же; старт не передаётся.
 */
export const issuedReturnPoint = (ret: InvoiceReturn): StepReturnPoint | null => stepOfReturn(ret);

export interface InvoiceIssueStepsInput extends InvoiceReturn {
    /** Сборка сделки была, когда форма открылась (у экспресс-счёта до первого счёта — нет) */
    hadBuild: boolean;
}

/**
 * Степпер полного потока над формой счёта: пришли с шага полного потока (в том
 * числе через вкладку «Счета») или у сделки есть сборка. Быстрый счёт в пустой
 * сделке и форма из вкладки во время экспресс-счёта идут без шагов.
 */
export const invoiceIssueShowsSteps = ({ hadBuild, ...ret }: InvoiceIssueStepsInput): boolean =>
    isFlowReturnPoint(stepOfReturn(ret)) || hadBuild;
