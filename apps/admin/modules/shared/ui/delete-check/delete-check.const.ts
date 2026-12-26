import type { ApiErrorTexts } from '@/modules/entities/pbx/lib/api-error-text';

export const DELETE_CHECK_TEXT = {
    loading: 'Проверяю, что привязано…',
    loadError: 'Не удалось проверить, можно ли удалить',
    blockers: 'Мешает удалить',
    blocked: 'Удалить нельзя: сервер считает это не пустым.',
    nothingRemovable: 'Ничего служебного не привязано.',
    irreversible: 'Вернуть нельзя.',
    close: 'Закрыть',
    confirm: 'Удалить',
    deleting: 'Удаляю…',
    removed: 'Удалено вместе с ним',
} as const;

export const DELETE_ERROR_TEXT: ApiErrorTexts = {
    forbidden: 'Нет прав на удаление',
    unauthorized: 'Сессия истекла, войдите снова',
    notFound: 'Запись не найдена: возможно, уже удалена',
    badRequest: 'Подтверждение не совпало',
    network: 'Сервер не отвечает',
    other: (status) =>
        status === 409
            ? 'Удалить нельзя: появились привязанные данные'
            : `Ошибка сервера (${status})`,
    unknown: 'Не удалось выполнить операцию',
};
