/**
 * Настройка-стадии воронки сделок (`pick` = `bitrix-deal-stage[s]` в
 * дескрипторе бэка): значение — идентификаторы стадий Битрикса в том виде,
 * в каком их принимает запись в сделку (`C97:UC_YJOC8K`).
 *
 * Зачем отдельный виджет, а не ввод руками: такие стадии владелец портала
 * завёл сам, и код им сгенерировал Битрикс, поэтому в каноне portal-lib их
 * нет и подсказать код неоткуда. Опечатка в коде молча означала бы «сделка
 * не двигается»: потребитель не нашёл бы стадию и оставил сделку на месте.
 */

/** Сколько стадий кладётся в значение — по коду выбора. */
export const DEAL_STAGE_PICK_MODE = {
    'bitrix-deal-stage': 'single',
    'bitrix-deal-stages': 'multi',
} as const;

export type DealStagePick = keyof typeof DEAL_STAGE_PICK_MODE;
export type DealStagePickMode = (typeof DEAL_STAGE_PICK_MODE)[DealStagePick];

const isDealStagePick = (pick: unknown): pick is DealStagePick =>
    typeof pick === 'string' && pick in DEAL_STAGE_PICK_MODE;

/**
 * Режим выбора стадий; не выбор стадий (поля, сотрудники) — `null`.
 *
 * Единственное и множественное число различаются намеренно, как у
 * `bitrix-user` и `bitrix-users`: множественный выбор в одиночной настройке
 * сохранил бы «C97:A,C97:B» одной строкой, а потребитель принял бы это за
 * один несуществующий код стадии.
 */
export const dealStagePickModeOf = (pick: unknown): DealStagePickMode | null =>
    isDealStagePick(pick) ? DEAL_STAGE_PICK_MODE[pick] : null;
