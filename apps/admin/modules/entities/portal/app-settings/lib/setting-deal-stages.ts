import { parseSettingList } from './setting-list';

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

/**
 * Значение настройки → идентификаторы стадий.
 *
 * Регистр НЕ трогаем, в отличие от UF-имён полей: `C97:UC_YJOC8K` Битрикс
 * принимает только как есть, и верхний регистр превратил бы его в код
 * несуществующей стадии.
 */
export const parseStageIds = (raw: unknown): string[] => parseSettingList(raw);

interface PickableStage {
    id: string;
    name: string;
}

/**
 * Стадии для списка выбора: сначала выбранные, затем остальные, совпавшие с
 * поиском по названию или коду (без учёта регистра). Выбранные видны
 * всегда — иначе снять отметку можно было бы, только угадав поиск.
 */
export const orderPickableStages = <T extends PickableStage>(
    stages: readonly T[],
    selected: ReadonlySet<string>,
    query: string,
): T[] => {
    const needle = query.trim().toLowerCase();
    const matches = (stage: T): boolean =>
        !needle ||
        stage.name.toLowerCase().includes(needle) ||
        stage.id.toLowerCase().includes(needle);
    const isSelected = (stage: T): boolean => selected.has(stage.id);
    return [
        ...stages.filter(isSelected),
        ...stages.filter(stage => !isSelected(stage) && matches(stage)),
    ];
};

/**
 * Выбранные идентификаторы, которых нет среди живых стадий портала: стадию
 * удалили или пересобрали воронку. Показываются отдельно, чтобы их можно
 * было снять, — молча выбрасывать чужой выбор нельзя.
 */
export const missingStageIds = (
    selected: readonly string[],
    stages: readonly PickableStage[],
): string[] => {
    const live = new Set(stages.map(stage => stage.id));
    return selected.filter(id => !live.has(id));
};
