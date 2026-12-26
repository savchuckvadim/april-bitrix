import type { Tone } from '@workspace/april-ui/tones';
import { CONNECTION_TEXT } from '../../consts/connection.const';
import { CONNECTION_STEP_TEXT } from '../../consts/connection-steps.const';
import {
    CONNECTION_OPTIONAL_STEPS,
    CONNECTION_STEP_CODES,
    type ConnectionFlow,
    type ConnectionFlowStep,
    type ConnectionStepStatus,
} from '../../model';

/** Шаг на экране: без статуса, если сервер его не прислал. */
export type ConnectionStepView = Omit<ConnectionFlowStep, 'status'> & {
    status: ConnectionStepStatus | null;
};

export interface StepStatusView {
    label: string;
    tone: Tone;
}

/** Подпись и цвет значка статуса шага. */
export const STEP_STATUS_VIEW: Record<ConnectionStepStatus, StepStatusView> = {
    done: { label: 'Готово', tone: 'success' },
    todo: { label: 'Нужно сделать', tone: 'info' },
    warn: { label: 'Внимание', tone: 'warning' },
    blocked: { label: 'Недоступно', tone: 'muted' },
};

/** Своё сделали, ждём клиента: подтвердит — шаг станет готовым сам. */
export const WAITING_STATUS_VIEW: StepStatusView = {
    label: 'Ждём подтверждения',
    tone: 'warning',
};

/** Статуса нет (сводка не загрузилась) или он незнакомый. */
export const UNKNOWN_STATUS_VIEW: StepStatusView = {
    label: 'Нет данных',
    tone: 'muted',
};

const isKnownStatus = (status: string): status is ConnectionStepStatus =>
    Object.prototype.hasOwnProperty.call(STEP_STATUS_VIEW, status);

/** Шаг ждёт клиента. Сделанный уже ничего не ждёт. */
export const isWaitingStep = (step: {
    status: string | null;
    waiting?: boolean;
}): boolean => step.waiting === true && step.status !== 'done';

export const stepStatusView = (
    status: string | null,
    waiting = false,
): StepStatusView => {
    if (isWaitingStep({ status, waiting })) return WAITING_STATUS_VIEW;
    return status !== null && isKnownStatus(status)
        ? STEP_STATUS_VIEW[status]
        : UNKNOWN_STATUS_VIEW;
};

/** HTTP 404. AxiosError — `response.status`, клиент пакета — `status`. */
export const isNotFoundError = (error: unknown): boolean => {
    if (!error || typeof error !== 'object') return false;
    const { response, status } = error as {
        response?: { status?: unknown };
        status?: unknown;
    };
    return response?.status === 404 || status === 404;
};

/** Шаги по умолчанию — когда статусов нет, а блоки шагов показать нужно. */
export const fallbackSteps = (): ConnectionStepView[] =>
    CONNECTION_STEP_CODES.map(code => ({
        code,
        title: CONNECTION_STEP_TEXT[code].title,
        status: null,
        summary: '',
        hint: '',
    }));

/** loading — ждём, ready — статусы есть, not_found — нет портала, failed — ошибка. */
export type ConnectionFlowState = 'loading' | 'ready' | 'not_found' | 'failed';

export interface ConnectionFlowInput {
    data: ConnectionFlow | undefined;
    error: unknown;
    isLoading: boolean;
}

export interface ConnectionFlowViewModel {
    state: ConnectionFlowState;
    steps: ConnectionStepView[];
}

/**
 * Состояние мастера и шаги к показу. Портала нет — шагов тоже нет; прочая
 * ошибка — шаги без статусов: их блоки работают и без сводки.
 */
export const resolveConnectionFlow = ({
    data,
    error,
    isLoading,
}: ConnectionFlowInput): ConnectionFlowViewModel => {
    if (data) {
        return {
            state: 'ready',
            steps: data.steps.length > 0 ? data.steps : fallbackSteps(),
        };
    }
    if (isLoading) return { state: 'loading', steps: [] };
    if (isNotFoundError(error)) return { state: 'not_found', steps: [] };
    return { state: 'failed', steps: fallbackSteps() };
};

/** «Готово N из M» по обязательным шагам; статусов нет — `null`. */
export const connectionProgress = (
    steps: readonly ConnectionStepView[],
): { done: number; total: number } | null => {
    if (steps.every(step => step.status === null)) return null;
    const required = steps.filter(
        step => !CONNECTION_OPTIONAL_STEPS.includes(step.code),
    );
    return {
        done: required.filter(step => step.status === 'done').length,
        total: required.length,
    };
};

/** «Что сделать: …»; пустая подсказка — `null`, готовый префикс не дублируется. */
export const stepHintText = (hint: string): string | null => {
    const text = hint.trim();
    if (!text) return null;
    const prefix = CONNECTION_TEXT.hintPrefix;
    const stem = prefix.slice(0, -1).toLowerCase();
    return text.toLowerCase().startsWith(stem) ? text : `${prefix} ${text}`;
};
