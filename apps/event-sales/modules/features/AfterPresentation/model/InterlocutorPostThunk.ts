import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import {
    EV_CONTACT_PROP,
    updateContactBaseFields,
} from '@/modules/entities/EventContact';
import { selectInterlocutorPostWrite } from '../lib/check-presentation.submit';

/**
 * Должность собеседника из отправленного отчёта — в контакт «С кем
 * говорили», если у контакта в Битриксе она пустая
 * (`selectInterlocutorPostWrite`). Заполненную не трогаем.
 *
 * Пишет общий путь правки контакта (`updateContactBaseFields`: портал, затем
 * стор; сбой — в журнал ошибок фронта). Отправку отчёта запись не держит и
 * не ломает: итог только в журнал.
 */
export const writeInterlocutorPostToContact =
    () =>
    async (dispatch: AppDispatch, getState: AppGetState): Promise<void> => {
        const write = selectInterlocutorPostWrite(getState());
        if (!write) return;
        try {
            const error = await dispatch(
                updateContactBaseFields(write.contactId, {
                    [EV_CONTACT_PROP.POST]: write.post,
                }),
            );
            if (error) {
                console.warn(
                    'Должность собеседника не записалась в контакт',
                    error,
                );
            }
        } catch (error) {
            console.warn(
                'Должность собеседника не записалась в контакт',
                error,
            );
        }
    };
