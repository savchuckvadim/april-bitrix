import { APP_ERROR } from '../types/app/app-type';

interface AppErrorText {
    title: string;
    description: string;
}

export const APP_ERROR_TEXT: Record<APP_ERROR, AppErrorText> = {
    [APP_ERROR.BITRIX]: {
        title: 'Нет связи с Битрикс24',
        description:
            'Приложение работает только внутри Битрикс24: откройте его из карточки компании, сделки или задачи. Если оно открыто там, нажмите «Повторить».',
    },
    [APP_ERROR.USER]: {
        title: 'Не удалось определить сотрудника',
        description:
            'Битрикс24 не сообщил, кто открыл приложение. Нажмите «Повторить».',
    },
    [APP_ERROR.COMPANY]: {
        title: 'Компания не найдена',
        description:
            'Откройте приложение из карточки компании, сделки или задачи, к которой привязана компания.',
    },
    [APP_ERROR.UNKNOWN]: {
        title: 'Приложение не открылось',
        description: 'Проверьте связь с интернетом и нажмите «Повторить».',
    },
};
