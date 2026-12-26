import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';

/**
 * Чтение ответственного сделки для подписи документов:
 * - `none` — читать некого: сделки нет или её ответственный и есть текущий
 *   пользователь;
 * - `loading` — ответственный читается;
 * - `ready` — прочитан, документы подписывает он;
 * - `failed` — прочитать не удалось (сбой, таймаут, пустой ответ, сделка
 *   задана, но не прочиталась): перед документом менеджер подтверждает подпись
 *   своим именем.
 */
export type AssigneeStatus = 'none' | 'loading' | 'ready' | 'failed';

/**
 * Кто подписывает:
 * - `self` — текущий пользователь (сделки нет или он и есть ответственный);
 * - `assignee` — ответственный сделки с этим ID;
 * - `unknown` — сделка задана, но ответственный неизвестен (сделка не
 *   прочиталась или в ней нет ответственного).
 */
export type SignerPlan = { kind: 'self' } | { kind: 'assignee'; assigneeId: number } | { kind: 'unknown' };

/** Что нужно правилу подписанта из состояния приложения. */
export interface SignerSource {
    dealId: number | null;
    user: Pick<IBXUser, 'ID'> | null;
    deal: Pick<IBXDeal, 'ASSIGNED_BY_ID'> | null;
}

/**
 * Источник правила из среза `app`: ID сделки лежит рядом с `bitrix`. Сделку
 * только что создал конструктор и её ещё не прочитали (`createdDealAssigneeId`):
 * её ответственный известен — менеджер, от лица которого она создана.
 */
export const signerSourceOf = (app: {
    dealId: number | null;
    bitrix: { user: Pick<IBXUser, 'ID'> | null; deal: Pick<IBXDeal, 'ASSIGNED_BY_ID'> | null };
    createdDealAssigneeId?: number | null;
}): SignerSource => ({
    dealId: app.dealId,
    user: app.bitrix.user,
    deal:
        app.bitrix.deal ??
        (app.createdDealAssigneeId ? { ASSIGNED_BY_ID: String(app.createdDealAssigneeId) } : null),
});

/** Ответственный сделки; 0 — сделки нет или ответственный не указан. */
export const resolveAssigneeId = (deal: Pick<IBXDeal, 'ASSIGNED_BY_ID'> | null | undefined): number =>
    Number(deal?.ASSIGNED_BY_ID) || 0;

/**
 * Правило подписанта документов: сделка есть — её ответственный; сделки нет —
 * текущий пользователь. Ответственного компании правило не берёт. Сделка
 * задана, но не прочиталась, — ответственный неизвестен. Ответственный сделки
 * и есть текущий пользователь — читать никого не нужно.
 */
export const signerPlanOf = ({ dealId, deal, user }: SignerSource): SignerPlan => {
    if (!dealId) return { kind: 'self' };
    const assigneeId = resolveAssigneeId(deal);
    if (!assigneeId) return { kind: 'unknown' };
    if (assigneeId === Number(user?.ID)) return { kind: 'self' };
    return { kind: 'assignee', assigneeId };
};

/** Тот же подписант: правило дало тот же план (сделка не сменилась во время ожидания). */
export const isSameSignerPlan = (left: SignerPlan, right: SignerPlan): boolean =>
    left.kind === right.kind &&
    (left.kind !== 'assignee' || (right.kind === 'assignee' && left.assigneeId === right.assigneeId));

/** Состояние чтения сразу после того, как сделка стала известна. */
export const initialAssigneeStatus = (source: SignerSource): AssigneeStatus => {
    const plan = signerPlanOf(source);
    if (plan.kind === 'assignee') return 'loading';
    return plan.kind === 'unknown' ? 'failed' : 'none';
};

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
 * иначе — текущий пользователь. Потоки формирования перед этим ждут
 * подписанта (ensureDocumentSigner), а запасной ход подтверждает менеджер.
 */
export const documentSignerOf = (
    bitrix: SignerSource & {
        user: IBXUser | null;
        assignedUser: IBXUser | null;
        assigneeStatus: AssigneeStatus;
    },
): IBXUser | null => {
    const plan = signerPlanOf(bitrix);
    if (plan.kind !== 'assignee') return bitrix.user;
    const { assignedUser, assigneeStatus } = bitrix;
    const ready = assigneeStatus === 'ready' && Number(assignedUser?.ID) === plan.assigneeId;
    return ready ? assignedUser : bitrix.user;
};

/** Имя сотрудника для подписи: имя и фамилия (легаси getDocumentUserByBxUser). */
export const employeeNameOf = (user: Pick<IBXUser, 'NAME' | 'LAST_NAME'> | null | undefined): string =>
    [user?.NAME, user?.LAST_NAME].filter(Boolean).join(' ').trim();
