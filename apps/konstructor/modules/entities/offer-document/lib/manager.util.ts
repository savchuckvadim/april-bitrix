import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import type { RootState } from '@/modules/app/model/store';
import { employeeNameOf, selectDocumentSigner } from '../../deal';
import type { OfferManager } from '../../document-payload';

/** Менеджер в подписи КП из сотрудника Битрикса (легаси getDocumentUserByBxUser). */
export const managerFromBxUser = (user: IBXUser | null | undefined): OfferManager => ({
    name: employeeNameOf(user),
    email: user?.EMAIL ?? '',
    phone: user?.WORK_PHONE || user?.PERSONAL_MOBILE || '',
    position: user?.WORK_POSITION ?? '',
});

/**
 * Менеджер документа из состояния: подписант по правилу documentSignerOf
 * (ответственный сделки; без сделки — текущий пользователь). Потоки
 * формирования перед отправкой ждут подписанта (ensureDocumentManager).
 */
export const selectDocumentManager = (state: RootState): OfferManager =>
    managerFromBxUser(selectDocumentSigner(state));
