import { customAxios } from '@workspace/nest-admin-api';
import type {
    ConnectionBoard,
    StartConnectionPayload,
    StartConnectionResult,
} from '../../model';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/**
 * Раздел «Подключение» (бэк: @lib/cabinet `admin/cabinet/connection-board`
 * и `admin/cabinet/connections`) — пути руками поверх общего `customAxios`,
 * как в разделе «Кабинет».
 */
export class ConnectHelper {
    /** Все порталы с шагами и клиенты без портала. */
    board(): Promise<ConnectionBoard> {
        return customAxios<ConnectionBoard>({
            url: '/api/admin/cabinet/connection-board',
            method: 'GET',
        });
    }

    /** Завести или взять организацию и портал. Повтор безопасен. */
    start(payload: StartConnectionPayload): Promise<StartConnectionResult> {
        return customAxios<StartConnectionResult>({
            url: '/api/admin/cabinet/connections',
            method: 'POST',
            headers: JSON_HEADERS,
            data: payload,
        });
    }
}
