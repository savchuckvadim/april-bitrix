import { DIGEST_METRIC_BY_CODE, formatDigestDay } from '@/modules/entities/digest';
import type { DigestDrillCode } from '../../lib/digest-drill.util';

/** Заголовок экрана: «Иванова Анна · Задачи с утра · чт, 11 декабря 2026». */
export const drillTitle = (name: string, code: DigestDrillCode, date: string): string =>
    `${name} · ${DIGEST_METRIC_BY_CODE[code].label} · ${formatDigestDay(date)}`;

/** Пояснение под заголовком — определение колонки из каталога. */
export const drillDescription = (code: DigestDrillCode): string =>
    DIGEST_METRIC_BY_CODE[code].hint;
