import type { Tone } from '@workspace/april-ui/tones';
import { CONNECTION_STEP_TITLE, CONNECTION_TEXT } from '../../consts/connection.const';
import {
    CONNECTION_STEP_CODES,
    type ConnectionFlow,
    type ConnectionFlowStep,
    type ConnectionStepCode,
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

/** Статуса нет (сервер не обновлён) или он незнакомый. */
export const UNKNOWN_STATUS_VIEW: StepStatusView = { label: 'Нет данных', tone: 'muted' };

const isKnownStatus = (status: string): status is ConnectionStepStatus =>
    Object.prototype.hasOwnProperty.call(STEP_STATUS_VIEW, status);

export const stepStatusView = (status: string | null): StepStatusView =>
    status !== null && isKnownStatus(status) ? STEP_STATUS_VIEW[status] : UNKNOWN_STATUS_VIEW;

/** HTTP 404: ручки на сервере ещё нет. AxiosError — `response.status`, клиент пакета — `status`. */
export const isNotFoundError = (error: unknown): boolean => {
    if (!error || typeof error !== 'object') return false;
    const { response, status } = error as { response?: { status?: unknown }; status?: unknown };
    return response?.status === 404 || status === 404;
};

/** Шаги по умолчанию — когда статусов нет, а блоки шагов показать нужно. */
export const fallbackSteps = (): ConnectionStepView[] =>
    CONNECTION_STEP_CODES.map(code => ({
        code,
        title: CONNECTION_STEP_TITLE[code],
        status: null,
        summary: '',
        hint: '',
    }));

/** loading — ждём, ready — статусы есть, outdated — сервер не обновлён, failed — ошибка. */
export type ConnectionFlowState = 'loading' | 'ready' | 'outdated' | 'failed';

export interface ConnectionFlowInput {
    data: ConnectionFlow | undefined;
    error: unknown;
    isLoading: boolean;
}

export interface ConnectionFlowViewModel {
    state: ConnectionFlowState;
    steps: ConnectionStepView[];
}

/** Состояние страницы и шаги к показу; без статусов — шаги по умолчанию. */
export const resolveConnectionFlow = ({
    data,
    error,
    isLoading,
}: ConnectionFlowInput): ConnectionFlowViewModel => {
    if (data) {
        return { state: 'ready', steps: data.steps.length > 0 ? data.steps : fallbackSteps() };
    }
    if (isLoading) return { state: 'loading', steps: [] };
    return { state: isNotFoundError(error) ? 'outdated' : 'failed', steps: fallbackSteps() };
};

/** «Готово N из M»; статусов нет — `null`. */
export const connectionProgress = (
    steps: readonly ConnectionStepView[],
): { done: number; total: number } | null => {
    const known = steps.filter(step => step.status !== null);
    if (known.length === 0) return null;
    return { done: known.filter(step => step.status === 'done').length, total: steps.length };
};

/** Какие шаги раскрыть сразу: первый, у которого есть что делать. */
export const initialOpenCodes = (steps: readonly ConnectionStepView[]): ConnectionStepCode[] => {
    const current = steps.find(step => step.status !== null && step.status !== 'done');
    return current ? [current.code] : [];
};

/** «Что сделать: …»; пустая подсказка — `null`, готовый префикс не дублируется. */
export const stepHintText = (hint: string): string | null => {
    const text = hint.trim();
    if (!text) return null;
    const prefix = CONNECTION_TEXT.hintPrefix;
    const stem = prefix.slice(0, -1).toLowerCase();
    return text.toLowerCase().startsWith(stem) ? text : `${prefix} ${text}`;
};

/** id карточки шага — для перехода к ней со страницы. */
export const stepAnchorId = (code: ConnectionStepCode): string => `connection-step-${code}`;
