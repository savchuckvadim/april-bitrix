// Шов прямого пути (пакетный, донора на бэке нет): см. PACKAGE_ONLY_PREFIXES в scripts/diff-back.mjs.
import { IBatchCommandFailure } from '../shared/batch/batch-group-buffer';

/**
 * Команды пишущего батча, сбой которых НЕ роняет прямой путь.
 *
 * Запись в таймлайн карточки (`add_timeline_*`, EventReportTimelineService)
 * — справочная: отчёт (сущность, задача, сделки, KPI) уже записан, а
 * досылать ленту нечем (у неё нет deferred-представления). Закрыть конверт
 * `incomplete` из-за неё значило бы показать менеджеру провал отчёта,
 * которого не было (решение владельца 10.12.2026) — сбой только в журнал.
 */
export const NON_CRITICAL_CMD_PREFIXES = ['add_timeline_'] as const;

/** Команда некритичная: её сбой — предупреждение, а не провал отчёта. */
export const isNonCriticalCmd = (cmd: string): boolean =>
    NON_CRITICAL_CMD_PREFIXES.some(prefix => cmd.startsWith(prefix));

/** Сбои некритичных команд — подмножество ошибок батча. */
export const pickNonCriticalFailures = (
    errors: readonly IBatchCommandFailure[],
): IBatchCommandFailure[] => errors.filter(failure => isNonCriticalCmd(failure.cmd));
