import {
    NO_FRAME_USER_ERROR,
    NOT_IN_BITRIX_ERROR,
    type StartError,
} from './init-errors';

interface StartErrorText {
    title: string;
    description: string;
}

export const START_ERROR_TEXT: Record<StartError, StartErrorText> = {
    [NOT_IN_BITRIX_ERROR]: {
        title: 'Нет связи с Битрикс24',
        description:
            'Приложение работает только внутри Битрикс24: откройте его из карточки компании, сделки, лида или задачи. Если оно открыто там, нажмите «Повторить».',
    },
    [NO_FRAME_USER_ERROR]: {
        title: 'Не удалось определить пользователя',
        description:
            'Битрикс24 не отдал данные пользователя. Нажмите «Повторить».',
    },
};
