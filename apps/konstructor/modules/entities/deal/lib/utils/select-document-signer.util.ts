import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import type { RootState } from '@/modules/app/model/store';
import { documentSignerOf } from './document-signer.util';

/**
 * Подписант документов из состояния: ответственный сделки (прочитанный), без
 * сделки или пока не прочитан — текущий пользователь. Правило — documentSignerOf.
 */
export const selectDocumentSigner = (state: RootState): IBXUser | null => documentSignerOf(state.app.bitrix);
