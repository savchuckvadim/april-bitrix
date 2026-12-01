import { digitsOf, normalizeInn } from '@/modules/shared/lib/inn-validate.util';

/**
 * Строка под ИНН в «Кому»:
 *  - requisite — ИНН из реквизитов;
 *  - replaced — менеджер поставил свой, рядом кнопка «вернуть из реквизитов»;
 *  - invalid — свой ИНН не сходится по контрольной сумме (в КП и счёт уйдёт он же);
 *  - null — реквизита с ИНН нет, пояснять нечего.
 */
export type RecipientInnNoteKind = 'requisite' | 'replaced' | 'invalid';

export interface RecipientInnNote {
    kind: RecipientInnNoteKind;
    text: string;
    /** Есть ИНН реквизита, к которому можно вернуться */
    canRestore: boolean;
}

export const recipientInnNote = (recipientInn: string, requisiteInn: string | null): RecipientInnNote | null => {
    const value = recipientInn.trim();
    if (requisiteInn && digitsOf(value) === digitsOf(requisiteInn)) {
        return { kind: 'requisite', text: 'из реквизитов', canRestore: false };
    }
    if (value && !normalizeInn(value)) {
        return { kind: 'invalid', text: 'не сходится контрольная сумма', canRestore: Boolean(requisiteInn) };
    }
    if (requisiteInn) return { kind: 'replaced', text: 'свой ИНН', canRestore: true };
    return null;
};
