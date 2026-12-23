/**
 * Презентации дайджеста по требованию — локальные типы до перегенерации
 * orval-клиента. Зеркало контракта бэка (back/apps/kpi-report-sales/src/digest:
 * constants/digest-presentations-mode.const.ts, dto/digest-request.dto.ts).
 *
 * Презентации и продажи дня — самая дорогая для Битрикса часть дайджеста, а
 * нужны они только на подвкладках «Презентации» и «Продажи». Обычный запрос —
 * `onDemand`: бэк отдаёт их, только если они уже готовы в кэше (фоновое
 * обновление, прошлое открытие), иначе раздел — `deferred`. Открыли
 * подвкладку — тот же запрос с `now`: основа и задачи берутся из кэша частей,
 * считаются только презентации.
 */
import { DIGEST_SECTION_STATUS, DIGEST_SECTION_STATUSES } from './digest-sections.types';

/**
 * Когда считать презентации и продажи дня (поле запроса `presentations`):
 * now — сразу (без поля бэк считает так же); onDemand — только готовые из
 * кэша, иначе раздел `deferred`.
 */
export const DIGEST_PRESENTATIONS_MODES = ['now', 'onDemand'] as const;
export type DigestPresentationsMode = (typeof DIGEST_PRESENTATIONS_MODES)[number];

/** Значения режимов (без строк в коде). */
export const DIGEST_PRESENTATIONS_MODE = {
    now: 'now',
    onDemand: 'onDemand',
} as const satisfies Record<DigestPresentationsMode, DigestPresentationsMode>;

/**
 * Состояние раздела презентаций: как у прочих разделов и deferred — по
 * требованию не считались (данных нет, presentations — null). Бывает и в
 * итоговом ответе.
 */
export const DIGEST_PRESENTATIONS_SECTION_STATUSES = [
    ...DIGEST_SECTION_STATUSES,
    'deferred',
] as const;
export type DigestPresentationsSectionStatus =
    (typeof DIGEST_PRESENTATIONS_SECTION_STATUSES)[number];

/** Значения состояний раздела презентаций (без строк в коде). */
export const DIGEST_PRESENTATIONS_SECTION_STATUS = {
    ...DIGEST_SECTION_STATUS,
    deferred: 'deferred',
} as const satisfies Record<
    DigestPresentationsSectionStatus,
    DigestPresentationsSectionStatus
>;
