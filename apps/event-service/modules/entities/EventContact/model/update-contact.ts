import type { AppDispatch } from '@/modules/app/model/store';
import { Bitrix, isBitrixAccessDenied } from '@workspace/bitrix';
import { getContactChanges, type ContactDraft } from '../lib/contact-edit';
import type { PBXContactStateItem } from '../type/pbx-contact-type';
import { eventContactActions } from './EventContactSlice';
import { readContact } from './EventContactThunk';

const NOT_SAVED =
    'Контакт не сохранён. Проверьте данные и связь и нажмите «Сохранить» ещё раз.';
const NO_RIGHTS =
    'Контакт не сохранён: в Битриксе у вас нет прав менять этот контакт.';

/**
 * Правка контакта: сначала портал, потом экран — до ответа в форме прежние
 * данные. Возвращает текст ошибки для окна; пустая строка — сохранено.
 */
export const updateContact =
    (contact: PBXContactStateItem, draft: ContactDraft) =>
    async (dispatch: AppDispatch): Promise<string> => {
        const changes = getContactChanges(contact, draft);
        if (!Object.keys(changes).length) return '';

        try {
            const response = await Bitrix.getService().contact.update(
                contact.ID,
                changes,
            );
            if (!response?.result) throw new Error('Портал не принял правку');
        } catch (error) {
            console.error(
                'Контакт не сохранён',
                error instanceof Error ? error.message : '',
            );
            return isBitrixAccessDenied(error) ? NO_RIGHTS : NOT_SAVED;
        }

        // ID новому телефону даёт портал, а без ID следующая правка добавила
        // бы второй. Не перечитали — контакт уже сохранён, показываем введённое.
        const saved = await dispatch(readContact(contact.ID)).catch(() => ({
            ...contact,
            ...changes,
        }));
        dispatch(eventContactActions.setUpdatedContact(saved));
        return '';
    };
