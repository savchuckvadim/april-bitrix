import type { PortalAppSettingValue } from '../model';

/**
 * Значение-JSON настройки (`editor` в дескрипторе бэка): проверка на лету,
 * форматирование и перевод текста поля в значение черновика.
 *
 * Сервер проверяет то же самое при сохранении (битый JSON — 400), здесь
 * ошибка видна раньше — пока владелец ещё печатает.
 */

/** Итог проверки текста: пусто и годный JSON — без ошибки. */
export interface JsonTextCheck {
    /** Текст ошибки словами (со строкой и столбцом); null — ошибки нет. */
    error: string | null;
}

const OK: JsonTextCheck = { error: null };

/** Строка и столбец (с 1) символа по смещению. */
const lineColumnAt = (text: string, offset: number) => {
    const lines = text.slice(0, Math.max(0, offset)).split('\n');
    return { line: lines.length, column: (lines.at(-1)?.length ?? 0) + 1 };
};

/**
 * Где сломан JSON. Движки пишут место по-разному: «at position 12»
 * (V8), «at line 3 column 1» (Firefox) — берём, что нашлось.
 */
export const checkJsonText = (text: string): JsonTextCheck => {
    if (!text.trim()) return OK;
    try {
        JSON.parse(text);
        return OK;
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const position = /position (\d+)/.exec(message);
        const lineColumn = /line (\d+) column (\d+)/.exec(message);
        const where = position
            ? lineColumnAt(text, Number(position[1]))
            : lineColumn
              ? { line: Number(lineColumn[1]), column: Number(lineColumn[2]) }
              : null;
        if (where) {
            return {
                error: `Ошибка в JSON: строка ${where.line}, столбец ${where.column}.`,
            };
        }
        return /end of (JSON )?(input|data)/i.test(message)
            ? {
                  error: 'Ошибка в JSON: текст оборвался — не хватает закрывающей скобки или кавычки.',
              }
            : { error: 'Ошибка в JSON: текст не разбирается.' };
    }
};

/** Отформатированный JSON (отступ 2); не разбирается — null. */
export const formatJsonText = (text: string): string | null => {
    if (!text.trim()) return null;
    try {
        return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
        return null;
    }
};

/** Текст поля → значение черновика: пусто — null (сброс на дефолт кода). */
export const jsonTextToValue = (text: string): PortalAppSettingValue =>
    text.trim() ? text : null;

/** Значение настройки → текст поля. */
export const valueToJsonText = (value: PortalAppSettingValue): string =>
    typeof value === 'string' ? value : '';
