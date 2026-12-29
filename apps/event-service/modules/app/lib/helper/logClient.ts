import { withBasePath } from '../utills/base-path';

/** Сообщение в журнал сервера; не ушло — форме это не мешает. */
export async function logClient(title: string, payload: unknown) {
    try {
        await fetch(withBasePath('/api/admin/logs'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title,
                level: 'error',
                payload,
                timestamp: new Date().toISOString(),
            }),
        });
    } catch (e) {
        console.warn('Не удалось отправить лог на сервер', e);
    }
}
