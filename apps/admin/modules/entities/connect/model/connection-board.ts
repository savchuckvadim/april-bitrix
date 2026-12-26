import type {
    ConnectionApproval,
    ConnectionClientRef,
    ConnectionOrigin,
    ConnectionStepStatus,
} from '@/modules/entities/portal/connection/model';

/**
 * Доска подключений (бэк: @lib/cabinet `GET admin/cabinet/connection-board`).
 * Формы описаны руками по договору от 25.12 — ручки ещё нет в клиенте orval.
 */
export interface ConnectionBoardStep {
    /** Строка: новый сервер может прислать шаг, о котором админка не знает. */
    code: string;
    status: ConnectionStepStatus;
    /** Ждём клиента, дальше можно идти; поля нет — не ждём. */
    waiting?: boolean;
}

/** Что делать по порталу дальше. */
export interface ConnectionBoardNextStep {
    code: string;
    title: string;
    hint: string;
}

export interface ConnectionBoardPortal {
    portalId: number;
    domain: string | null;
    client: ConnectionClientRef | null;
    origin: ConnectionOrigin;
    approval: ConnectionApproval;
    /** Шаги по порядку. */
    steps: ConnectionBoardStep[];
    doneCount: number;
    totalCount: number;
    /** Все шаги готовы — `null`. */
    nextStep: ConnectionBoardNextStep | null;
    updatedAt: string | null;
}

/** Организация, у которой ещё нет ни одного портала. */
export interface ConnectionBoardClient {
    clientId: number;
    name: string;
    email: string | null;
    createdAt: string | null;
}

export interface ConnectionBoard {
    /** Порядок сервера: ждущие одобрения, затем где сделано меньше. */
    portals: ConnectionBoardPortal[];
    clientsWithoutPortal: ConnectionBoardClient[];
}
