/**
 * Дайджест по частям — локальные типы до перегенерации orval-клиента.
 * Зеркало контракта бэка (back/apps/kpi-report-sales/src/digest:
 * constants/digest-progressive.const.ts, dto/digest-sections.dto.ts).
 *
 * Основа (записи и план дня, звонки) в любом ответе с данными готова; после
 * неё считаются задачи, последними — презентации и продажи. Промежуточный
 * ответ (status `partial`) несёт то, что уже готово, остальное — `pending`.
 */
import type { DigestPresentationsSectionStatus } from './digest-presentations-mode.types';

/** Статус промежуточного ответа: в конверте POST и в WS `kpi-report:digest:partial`. */
export const DIGEST_PARTIAL_STATUS = 'partial' as const;

/**
 * Состояние раздела: ready — посчитан; pending — ещё считается (только в
 * промежуточном ответе); failed — сбой, причина в предупреждениях;
 * off — выключен на портале.
 */
export const DIGEST_SECTION_STATUSES = ['ready', 'pending', 'failed', 'off'] as const;
export type DigestSectionStatus = (typeof DIGEST_SECTION_STATUSES)[number];

/** Значения состояний раздела (без строк в коде). */
export const DIGEST_SECTION_STATUS = {
    ready: 'ready',
    pending: 'pending',
    failed: 'failed',
    off: 'off',
} as const satisfies Record<DigestSectionStatus, DigestSectionStatus>;

/**
 * Разделы, которые считаются после основы:
 *  - tasks — колонки задач у сотрудников и в сводке, tasksMeta и
 *    «Просрочено сейчас» (от него зависит делитель «Ø все»,
 *    summary.usersCount);
 *  - presentations — презентации и продажи дня (ещё и `deferred` — по
 *    требованию не считались, см. digest-presentations-mode.types.ts).
 */
export interface DigestSections {
    tasks: DigestSectionStatus;
    presentations: DigestPresentationsSectionStatus;
}

export type DigestSectionKey = keyof DigestSections;
