import type {
    QuestionnaireAskedElsewhere,
    QuestionnaireDef,
    QuestionnaireItem,
} from '../model/questionnaire.type';

/**
 * Анкеты без вопросов, которые на экране уже задаёт другая форма.
 *
 * Отчёт о презентации спрашивает плановую дату покупки — её же спрашивают
 * чек-лист «Клиент на решении» и анкеты отчёта о звонке. Второй раз за
 * один отчёт менеджер её не заполняет: вопрос анкеты прячется.
 *
 * Обязательный вопрос анкеты прячется, только когда форма уже получила на
 * него ответ: пустой ответ формы не имеет права отменить требование
 * портала. Необязательный — прячется, пока его спрашивает форма.
 *
 * Сравнение — по коду поля pbx-реестра (`legacyFieldCode`), то есть по
 * встроенному набору; у вопросов портального каталога поле адресовано
 * готовым UF-именем, и их состав задаёт портал.
 *
 * Анкета, у которой ничего прятать не нужно, возвращается ТЕМ ЖЕ объектом:
 * подписки сравнивают наборы анкет по ссылкам, и новый объект на каждое
 * действие стора перерисовывал бы карточки.
 */
export const withoutAskedElsewhere = (
    defs: QuestionnaireDef[],
    elsewhere: QuestionnaireAskedElsewhere,
): QuestionnaireDef[] => {
    if (!elsewhere.asked.length) return defs;
    const asked = new Set(elsewhere.asked);
    const answered = new Set(elsewhere.answered);

    const isAskedElsewhere = (item: QuestionnaireItem): boolean => {
        const code = item.legacyFieldCode;
        if (!code || !asked.has(code)) return false;
        return !item.isRequired || answered.has(code);
    };

    return defs.map(def =>
        def.items.some(isAskedElsewhere)
            ? {
                  ...def,
                  items: def.items.filter(item => !isAskedElsewhere(item)),
              }
            : def,
    );
};

/** Наборы совпадают — повторно класть в стор нечего. */
export const isSameAskedElsewhere = (
    a: QuestionnaireAskedElsewhere,
    b: QuestionnaireAskedElsewhere,
): boolean =>
    a.asked.join(',') === b.asked.join(',') &&
    a.answered.join(',') === b.answered.join(',');
