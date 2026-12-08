import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import type { OfferManager } from '../../document-payload';

/**
 * Кто подписывает документ: ответственный сделки (без сделки — компании).
 * Не прочитан или это сам пользователь — текущий пользователь.
 */
export const documentSignerOf = (bitrix: {
    user: IBXUser | null;
    assignedUser: IBXUser | null;
}): IBXUser | null => bitrix.assignedUser ?? bitrix.user;

/** Менеджер в подписи КП из сотрудника Битрикса (легаси getDocumentUserByBxUser). */
export const managerFromBxUser = (user: IBXUser | null | undefined): OfferManager => ({
    name: [user?.NAME, user?.LAST_NAME].filter(Boolean).join(' ').trim(),
    email: user?.EMAIL ?? '',
    phone: user?.WORK_PHONE || user?.PERSONAL_MOBILE || '',
    position: user?.WORK_POSITION ?? '',
});
