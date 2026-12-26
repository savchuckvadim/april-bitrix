/**
 * «Подключение портала к April» (бэк: @lib/cabinet
 * `admin/cabinet/portals/:portalId/connection-flow`).
 *
 * Формы описаны руками по договору от 25.12, ручка ещё не прогнана через
 * orval. Если имена полей на бэке разойдутся — правится только этот файл.
 */

/** Шаги подключения в порядке выполнения. */
export const CONNECTION_STEP_CODES = [
    'client',
    'owner',
    'webhook',
    'app_keys',
    'install',
    'employees',
    'widgets',
    'entities',
    'auth_mode',
] as const;
export type ConnectionStepCode = (typeof CONNECTION_STEP_CODES)[number];

/** Шаги по желанию: в «готово N из M» не входят, как и в сводке сервера. */
export const CONNECTION_OPTIONAL_STEPS: readonly string[] = [
    'employees',
] satisfies ConnectionStepCode[];

/** done — сделано, todo — нужно сделать, warn — есть замечание, blocked — пока нельзя. */
export const CONNECTION_STEP_STATUSES = [
    'done',
    'todo',
    'warn',
    'blocked',
] as const;
export type ConnectionStepStatus = (typeof CONNECTION_STEP_STATUSES)[number];

/** Откуда портал: завели в админке или клиент установил приложение сам. */
export const CONNECTION_ORIGINS = ['manual', 'self_installed'] as const;
export type ConnectionOrigin = (typeof CONNECTION_ORIGINS)[number];

/** Одобрение портала; у заведённых в админке оно не требуется. */
export const CONNECTION_APPROVALS = [
    'not_required',
    'pending',
    'approved',
    'blocked',
] as const;
export type ConnectionApproval = (typeof CONNECTION_APPROVALS)[number];

/** Организация, к которой привязан портал. */
export interface ConnectionClientRef {
    id: number;
    name: string;
}

export interface ConnectionFlowStep {
    /** Строка, а не `ConnectionStepCode`: новый сервер может знать больше шагов. */
    code: string;
    title: string;
    status: ConnectionStepStatus;
    /**
     * Ждём клиента, дальше можно идти: владелец ещё не подтвердил почту.
     * Сервер до обновления поле не присылает — значит, не ждём.
     */
    waiting?: boolean;
    /** Что сейчас видно по порталу. */
    summary: string;
    /** Что сделать дальше. */
    hint: string;
}

export interface ConnectionFlow {
    portalId: number;
    domain: string | null;
    client: ConnectionClientRef | null;
    origin: ConnectionOrigin;
    approval: ConnectionApproval;
    /** Шаги приходят по порядку. */
    steps: ConnectionFlowStep[];
}
