import type { ClientResponseDto } from '@workspace/nest-admin-api';
import type { ClientStats } from '../model';

/** Сколько клиентов всего, действуют и отключены. */
export const clientStats = (
    clients: readonly ClientResponseDto[],
): ClientStats => {
    const active = clients.filter(client => client.is_active).length;
    return { total: clients.length, active, inactive: clients.length - active };
};
