/**
 * Тексты «что действует сейчас» в карточке норм и формы «Одна норма для
 * всех»: по-русски, без кодов.
 */

/** «1 сотрудник», «3 сотрудника», «5 сотрудников». */
export const employeesCount = (count: number): string => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    const word =
        mod10 === 1 && mod100 !== 11
            ? 'сотрудник'
            : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
              ? 'сотрудника'
              : 'сотрудников';
    return `${count.toLocaleString('ru-RU')} ${word}`;
};

/**
 * «у всех 2 сотрудников», «у всех 21 сотрудника», «у всех 5 сотрудников»
 * — после «у всех» (родительный падеж).
 */
export const employeesGenitive = (count: number): string => {
    const word =
        count % 10 === 1 && count % 100 !== 11 ? 'сотрудника' : 'сотрудников';
    return `${count.toLocaleString('ru-RU')} ${word}`;
};

/** Сколько имён «без нормы» называть, остальные — «и ещё N». */
export const PLAN_NORMS_NOW_NAMED_MAX = 5;

/** Основной список норм: только то, что действует сейчас. */
export const PLAN_NORMS_NOW_TEXT = {
    allEmployees: 'Все сотрудники',
    exceptions: 'Исключения',
    exceptionsHint:
        'У этих сотрудников своя норма — сегодня она важнее нормы для всех.',
    always: 'всегда',
    // date — «17.12.2026».
    since: (date: string) => `с ${date}`,
    // names — «Анна, Борис», rest — сколько ещё не названо.
    withoutNorm: (names: string, rest: number) =>
        `Без нормы: ${names}${rest > 0 ? ` и ещё ${employeesCount(rest)}` : ''}`,
    // date — «01.01.2027», value — «3 в день», who — «для всех» или имя.
    future: (date: string, value: string, who: string) =>
        `С ${date} будет ${value} — ${who}`,
    forAll: 'для всех',
    deleteFuture: 'Удалить',
    deleteFutureHint: 'Версия ещё не началась — её можно удалить.',
    // count — сколько сотрудников, value — «30 в месяц».
    sameForAll: (count: number, value: string) =>
        `У всех ${employeesGenitive(count)} ${value} — сделать одной нормой для всех?`,
    sameForAllAction: 'Сделать одной нормой',
    sameForAllHint:
        'Откроется «Одна норма для всех» с этим значением и сроком, действует с 1-го числа текущего месяца.',
    applyCommon: 'Одна норма для всех',
    applyCommonHint:
        'Задать всем сотрудникам одну норму с даты. Прежние личные нормы она заменит — кого-то можно оставить исключением.',
    history: 'История норм',
    historyHint:
        'Все версии: прошлые, заменённые, перекрытые общей нормой и будущие. По ним считаются прошлые периоды.',
} as const;

/** Форма «Одна норма для всех». */
export const PLAN_COMMON_NORM_TEXT = {
    // name — показатель.
    title: (name: string) => `Одна норма для всех: ${name}`,
    who: 'Кому: все сотрудники',
    value: 'Значение',
    unit: 'Срок',
    validFrom: 'Действует с',
    validFromHint:
        'Можно поставить прошлую дату — планы прошлых дней пересчитаются по новой норме.',
    submit: 'Применить для всех',
    cancel: 'Отмена',
    previewLoading: 'Смотрим, чьи нормы она заменит…',
    previewFailed: 'Не удалось проверить, чьи нормы она заменит.',
    beginningDate:
        'Выберите конкретную дату, не раньше 02.01.2000: с «всегда» норма для всех личные нормы не заменит.',
    previewRetry: 'Проверить ещё раз',
    previewPending: 'Дождитесь проверки, чьи нормы заменит новая норма.',
    // date — «01.12.2026».
    previewNone: (date: string) =>
        `С ${date} личных норм, которые она заменит, нет — у всех будет эта норма.`,
    // date — «01.12.2026».
    previewTitle: (date: string) =>
        `С ${date} эта норма заменит личные нормы:`,
    keep: 'оставить исключением',
    // name — сотрудник.
    keepAria: (name: string) => `Оставить исключением: ${name}`,
    keepHint:
        'Отмеченным останется их норма — с той же даты, с тем же значением.',
    staysTitle: 'Останутся своими нормами:',
    staysHint:
        'У них своя норма начинается в ту же дату или позже — она важнее нормы для всех. Будущую можно удалить: с её даты будет действовать норма для всех.',
    remove: 'удалить',
    // name — сотрудник, date — «01.02.2027».
    removeAria: (name: string, date: string) =>
        `Удалить будущую норму с ${date}: ${name}`,
    // date — «01.12.2026», names — «Анна, Борис», rest — сколько ещё не названо.
    newPlan: (date: string, names: string, rest: number) =>
        `Получат план с ${date}: ${names}${rest > 0 ? ` и ещё ${employeesCount(rest)}` : ''}`,
    newPlanHint:
        'До этой даты у них нормы не было. Если дата прошла — план появится и за прошлые дни.',
    // count — сколько ещё личных норм не из отделов продаж.
    others: (count: number) =>
        `Ещё личных норм не из отделов продаж (уволенные, другие отделы): ${count.toLocaleString('ru-RU')} — их тоже заменит.`,
} as const;
