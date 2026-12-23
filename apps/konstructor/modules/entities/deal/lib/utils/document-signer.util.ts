import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';

/**
 * Чтение ответственного сделки для подписи документов:
 * - `none` — читать некого: сделки нет или её ответственный и есть текущий
 *   пользователь;
 * - `loading` — ответственный читается;
 * - `ready` — прочитан, документы подписывает он;
 * - `failed` — не прочитался, документы подписывает текущий пользователь.
 */
export type AssigneeStatus = 'none' | 'loading' | 'ready' | 'failed';

/** Кто подписывает: сам текущий пользователь или ответственный сделки с этим ID. */
export type SignerPlan = { kind: 'self' } | { kind: 'assignee'; assigneeId: number };

/** Что нужно правилу подписанта из `app.bitrix`. */
export interface SignerSource {
    user: Pick<IBXUser, 'ID'> | null;
    deal: Pick<IBXDeal, 'ASSIGNED_BY_ID'> | null;
}

/** Ответственный сделки; 0 — сделки нет или ответственный не указан. */
export const resolveAssigneeId = (deal: Pick<IBXDeal, 'ASSIGNED_BY_ID'> | null | undefined): number =>
    Number(deal?.ASSIGNED_BY_ID) || 0;

/**
 * Правило подписанта документов: сделка есть — её ответственный; сделки нет —
 * текущий пользователь. Ответственного компании правило не берёт. Ответственный
 * сделки и есть текущий пользователь — читать никого не нужно.
 */
export const signerPlanOf = ({ deal, user }: SignerSource): SignerPlan => {
    const assigneeId = resolveAssigneeId(deal);
    if (!assigneeId || assigneeId === Number(user?.ID)) return { kind: 'self' };
    return { kind: 'assignee', assigneeId };
};

/** Состояние чтения сразу после того, как сделка стала известна: читать ли ответственного. */
export const initialAssigneeStatus = (source: SignerSource): AssigneeStatus =>
    signerPlanOf(source).kind === 'assignee' ? 'loading' : 'none';

/**
 * Прочитанный сотрудник подходит, только если он ответственный текущей сделки:
 * ответ по прежней сделке в стор не попадает.
 */
export const isCurrentAssignee = (source: SignerSource, assigneeId: number): boolean => {
    const plan = signerPlanOf(source);
    return plan.kind === 'assignee' && plan.assigneeId === assigneeId;
};

/**
 * Кто подписывает документ сейчас: ответственный сделки, если он прочитан;
 * иначе — текущий пользователь. Пока ответственный читается, потоки формирования
 * ждут его (ensureDocumentSigner), и сюда приходят уже с прочитанным.
 */
export const documentSignerOf = (
    bitrix: SignerSource & {
        user: IBXUser | null;
        assignedUser: IBXUser | null;
        assigneeStatus: AssigneeStatus;
    },
): IBXUser | null => {
    const plan = signerPlanOf(bitrix);
    if (plan.kind === 'self') return bitrix.user;
    const { assignedUser, assigneeStatus } = bitrix;
    const ready = assigneeStatus === 'ready' && Number(assignedUser?.ID) === plan.assigneeId;
    return ready ? assignedUser : bitrix.user;
};
