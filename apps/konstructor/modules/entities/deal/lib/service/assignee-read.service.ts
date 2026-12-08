import { Bitrix } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';

/** Поля подписи документа: имя, должность, почта, телефоны. */
const ASSIGNEE_SELECT = [
    'ID',
    'NAME',
    'LAST_NAME',
    'SECOND_NAME',
    'WORK_POSITION',
    'EMAIL',
    'WORK_PHONE',
    'PERSONAL_MOBILE',
];

/**
 * Сотрудник по ID (user.get): ответственный сделки для подписи документов.
 * Не прочитался — null, документы подпишет текущий пользователь.
 */
export const readAssignee = async (userId: number): Promise<IBXUser | null> => {
    try {
        const [user] = await Bitrix.getService().user.getByIds([userId], ASSIGNEE_SELECT);
        return user ?? null;
    } catch (error) {
        console.warn(`deal: ответственный ${userId} не прочитался`, error);
        return null;
    }
};
