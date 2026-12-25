import type { AdminClientGetAllClientsParams } from '@workspace/nest-admin-api';

/**
 * Все клиенты: фильтры не передаются вовсе. Пустая строка не годится —
 * `is_active=` бэк понимает как «только отключённые» (`isActive === 'true'`),
 * и действующие клиенты из списка пропадают. В типе запроса оба поля
 * обязательны, отсюда приведение.
 */
export const ALL_CLIENTS_PARAMS = {} as AdminClientGetAllClientsParams;
