/** Ручка живости — одна у всех наших бэкендов (`/api/health/ready` не она). */
export const CONNECTION_HEALTH_PATH = '/api/health';

/** Сколько ждём ответа на проверку связи. */
export const CONNECTION_PROBE_TIMEOUT_MS = 4_000;

/** Пауза между проверками, пока бэкенд не отвечает. */
export const CONNECTION_PROBE_INTERVAL_MS = 3_000;

/** Сколько запрос на чтение ждёт восстановления связи. */
export const CONNECTION_WAIT_LIMIT_MS = 60_000;

/**
 * Разброс повторов: после восстановления запросы всех открытых вкладок не
 * должны прийти на сервер в одну и ту же секунду.
 */
export const CONNECTION_RETRY_JITTER_MS = 1_500;

/** Сколько держится «связь восстановлена». */
export const CONNECTION_RESTORED_MS = 5_000;

/** Обрыв короче этого не показываем: плашка только мигнула бы. */
export const CONNECTION_NOTICE_DELAY_MS = 1_000;
