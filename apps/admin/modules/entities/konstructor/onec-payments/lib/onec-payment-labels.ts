import type { SelectFieldOption } from '@workspace/april-ui/fields';
import type { StatusTone } from '@workspace/april-ui/tones';
import { ONEC_PAYMENTS_ANY, ONEC_PAYMENTS_TEXT } from '../consts/onec-payments.consts';
import {
    ONEC_PAYMENT_STATE,
    type OnecMatchType,
    type OnecPaymentRefSource,
    type OnecPaymentState,
    type OnecPaymentStatus,
} from '../model';

/** Подпись, тон бейджа и пояснение по наведению. */
export interface OnecLabelView {
    label: string;
    tone: StatusTone;
    hint: string;
}

/** Состояния обработки операции (описания — со слов бэка). */
export const ONEC_PAYMENT_STATE_VIEW: Record<OnecPaymentState, OnecLabelView> = {
    queued: {
        label: 'В очереди',
        tone: 'info',
        hint: 'Ждёт обработки, 1С опросит результат позже',
    },
    matched: {
        label: 'Разложена',
        tone: 'success',
        hint: 'Платёж разложен по счетам; у отмены — доли сняты',
    },
    unmatched: {
        label: 'Спорная',
        tone: 'warning',
        hint: 'Счёт не найден или версию нельзя выбрать однозначно: привяжите вручную',
    },
    resolved: {
        label: 'Привязана вручную',
        tone: 'primary',
        hint: 'Менеджер привязал оплату в админке',
    },
    failed: {
        label: 'Ошибка',
        tone: 'destructive',
        hint: 'Обработка упала; 1С повторит ту же отправку',
    },
};

/** Что прислала 1С. */
export const ONEC_PAYMENT_STATUS_VIEW: Record<OnecPaymentStatus, OnecLabelView> = {
    paid: { label: 'Проведено', tone: 'success', hint: 'Поступление проведено в 1С' },
    cancelled: { label: 'Отменено', tone: 'warning', hint: 'Поступление отменено в 1С' },
};

/** Как найден счёт. */
export const ONEC_MATCH_TYPE_LABELS: Record<OnecMatchType, string> = {
    number: 'по номеру счёта',
    inn_sum: 'по ИНН и сумме',
    manual: 'вручную',
};

/** Откуда в платеже ссылка на счёт. */
export const ONEC_REF_SOURCE_LABELS: Record<OnecPaymentRefSource, string> = {
    invoices: 'расшифровка 1С',
    purpose: 'назначение платежа',
};

/** Варианты фильтра состояния: «любое» первым, дальше по ходу обработки. */
export const ONEC_PAYMENT_STATE_OPTIONS: readonly SelectFieldOption<
    OnecPaymentState | typeof ONEC_PAYMENTS_ANY
>[] = [
    { value: ONEC_PAYMENTS_ANY, label: ONEC_PAYMENTS_TEXT.anyState },
    ...Object.values(ONEC_PAYMENT_STATE).map(state => ({
        value: state,
        label: ONEC_PAYMENT_STATE_VIEW[state].label,
    })),
];
