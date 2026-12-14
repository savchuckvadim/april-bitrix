import type { CabinetAuthCheck, CabinetAuthCheckStep, CabinetAuthMode } from '../../model';

/** Можно ли переводить на OAuth: последняя проверка готова и режим ещё не `app`. */
export const canSwitchToApp = (
    check: CabinetAuthCheck | null,
    mode: CabinetAuthMode | undefined,
): boolean => !!check?.ready && !!mode && mode !== 'app';

/** Можно ли вернуть вебхук: режим известен и он не `webhook`. */
export const canRevertToWebhook = (mode: CabinetAuthMode | undefined): boolean =>
    !!mode && mode !== 'webhook';

const isStep = (value: unknown): value is CabinetAuthCheckStep => {
    if (!value || typeof value !== 'object') return false;
    const v = value as Record<string, unknown>;
    return (
        typeof v.step === 'string' &&
        typeof v.title === 'string' &&
        typeof v.status === 'string' &&
        typeof v.message === 'string'
    );
};

/**
 * Шаги проверки из тела ответа 400 на переключение (`{ message, steps }`).
 * Не 400 или нет шагов — `null`.
 */
export const parseCheckFromError = (error: unknown): CabinetAuthCheck | null => {
    if (!error || typeof error !== 'object') return null;
    const response = (error as { response?: { status?: number; data?: unknown } }).response;
    if (response?.status !== 400) return null;
    const data = response.data;
    if (!data || typeof data !== 'object') return null;
    const steps = (data as { steps?: unknown }).steps;
    if (!Array.isArray(steps) || steps.length === 0) return null;
    const valid = steps.filter(isStep);
    if (valid.length !== steps.length) return null;
    return { ready: false, steps: valid };
};
