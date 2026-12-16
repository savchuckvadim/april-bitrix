/**
 * «Подключение портала к April» (бэк: @lib/cabinet
 * `GET admin/cabinet/portals/:portalId/connection-flow`).
 *
 * Формы описаны руками, ручка ещё не прогнана через orval. Если имена полей
 * на бэке разойдутся — правится только этот файл.
 */

/** Шаги подключения в порядке выполнения. */
export const CONNECTION_STEP_CODES = [
    'webhook',
    'app_keys',
    'install',
    'organization',
    'widgets',
    'entities',
    'auth_mode',
] as const;
export type ConnectionStepCode = (typeof CONNECTION_STEP_CODES)[number];

/** done — сделано, todo — нужно сделать, warn — есть замечание, blocked — пока нельзя. */
export const CONNECTION_STEP_STATUSES = ['done', 'todo', 'warn', 'blocked'] as const;
export type ConnectionStepStatus = (typeof CONNECTION_STEP_STATUSES)[number];

export interface ConnectionFlowStep {
    code: ConnectionStepCode;
    title: string;
    status: ConnectionStepStatus;
    /** Что сейчас видно по порталу. */
    summary: string;
    /** Что сделать дальше. */
    hint: string;
}

export interface ConnectionFlow {
    /** Шаги приходят по порядку. */
    steps: ConnectionFlowStep[];
}
