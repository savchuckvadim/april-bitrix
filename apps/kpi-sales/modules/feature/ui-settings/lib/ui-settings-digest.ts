/**
 * Настройки дайджеста в блобе UI-настроек: колонки таблицы «По
 * сотрудникам», которые пользователь скрыл. Храним именно скрытые — новые
 * колонки по умолчанию видны. Блоб пришёл с бэка или из кэша — значения
 * могли протухнуть (колонку убрали из отчёта) или испортиться, поэтому
 * гидрация оставляет только известные коды колонок.
 */
// Прямой путь к справочнику, не барель сущности: барель тянет thunks и
// слушатели дайджеста, а этот файл входит в редьюсер стора.
import {
    DIGEST_TABLE_METRICS,
    type DigestMetricCode,
} from '@/modules/entities/digest/lib/digest-catalog';

const TABLE_CODES = new Set<string>(DIGEST_TABLE_METRICS);

const isTableCode = (value: unknown): value is DigestMetricCode =>
    typeof value === 'string' && TABLE_CODES.has(value);

/**
 * Скрытые колонки из блоба: только коды колонок таблицы, без повторов, в
 * порядке таблицы; не список — ничего не скрыто.
 */
export function sanitizeDigestHiddenColumns(raw: unknown): DigestMetricCode[] {
    if (!Array.isArray(raw)) return [];
    const hidden = new Set(raw.filter(isTableCode));
    return DIGEST_TABLE_METRICS.filter(code => hidden.has(code));
}
