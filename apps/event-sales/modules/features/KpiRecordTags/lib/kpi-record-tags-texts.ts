import type { KpiRecordTagsRole } from './kpi-record-tags.types';

/** Тексты «Изменить признаки» — по-русски, без кодов. */
export const KPI_TAGS_TEXT = {
    button: 'Изменить признаки',
    title: 'Признаки записи',
    description:
        'Исправьте признаки уже отправленного отчёта — они попадут в отчётность.',
    signs: 'Признаки',
    sources: 'Источник продажи',
    sourcesHint: 'Можно отметить несколько.',
    lastSourceHint:
        'Последний источник снять нельзя: по настройке портала он обязателен.',
    auto: 'Ставятся автоматически',
    kept: (count: number): string =>
        `Ещё ${count} ${plural(count, ['признак', 'признака', 'признаков'])} ` +
        'нельзя изменить здесь — они сохранятся как есть.',
    nothing: 'У этой записи нечего отметить.',
    loading: 'Загружаю признаки…',
    save: 'Сохранить',
    saving: 'Сохраняю…',
    saveAgain: 'Сохранить ещё раз',
    reload: 'Обновить',
    retry: 'Повторить',
    close: 'Закрыть',
    cancel: 'Отмена',
    saved: 'Признаки сохранены.',
    impersonation:
        'В режиме «Работать как» признаки можно только посмотреть: ' +
        'сохранить изменения может сам сотрудник или его руководитель.',
    editableUntil: (date: string): string => `Можно изменить до ${date}.`,
} as const;

/** Кем правящий приходится записи — подписью в окне; свой отчёт — без подписи. */
export const KPI_TAGS_ROLE_TEXT: Record<KpiRecordTagsRole, string | null> = {
    self: null,
    head: 'Вы правите как руководитель сотрудника.',
    superuser: 'Вы правите как суперпользователь.',
};

/** Тексты ошибок по коду ответа — когда сервер не прислал свой. */
export const KPI_TAGS_ERROR_TEXT = {
    badRequest: 'Так сохранить нельзя — проверьте отметки.',
    forbidden: 'Нет права менять признаки этой записи.',
    notFound: 'Запись не найдена — возможно, её удалили.',
    conflict: 'Признаки уже изменили — обновите и отметьте заново.',
    config:
        'В списке KPI нет поля «Признаки события» — его нужно установить в админке.',
    bitrix: 'Битрикс не принял запись — ничего не изменено, повторите.',
    unavailable: 'Не удалось прочитать запись в Битриксе — повторите позже.',
    unknown: 'Не получилось — повторите через минуту.',
} as const;

function plural(count: number, forms: readonly [string, string, string]): string {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
        return forms[1];
    }
    return forms[2];
}
