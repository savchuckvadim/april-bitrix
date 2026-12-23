import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import type { RootState } from '@/modules/app/model/store';
import { selectDocumentSigner } from '../../deal';
import type { OfferManager } from '../../document-payload';

/** Менеджер в подписи КП из сотрудника Битрикса (легаси getDocumentUserByBxUser). */
export const managerFromBxUser = (user: IBXUser | null | undefined): OfferManager => ({
    name: [user?.NAME, user?.LAST_NAME].filter(Boolean).join(' ').trim(),
    email: user?.EMAIL ?? '',
    phone: user?.WORK_PHONE || user?.PERSONAL_MOBILE || '',
    position: user?.WORK_POSITION ?? '',
});

/**
 * Менеджер документа из состояния: подписант по правилу documentSignerOf
 * (ответственный сделки; без сделки — текущий пользователь). Потоки
 * формирования перед этим ждут подписанта (ensureDocumentSigner).
 */
export const selectDocumentManager = (state: RootState): OfferManager =>
    managerFromBxUser(selectDocumentSigner(state));
