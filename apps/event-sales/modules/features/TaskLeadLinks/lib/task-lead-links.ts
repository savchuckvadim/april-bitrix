import { getTaskLinks } from '@/modules/entities/EventTask/lib/task-links';
import type { EventTask } from '@/modules/entities/EventTask';
import { isLeadOpen } from '@/modules/entities/RelatedCrm';
import type { RelatedLead } from '@/modules/entities/RelatedCrm';
import { hasPartnerCode } from '@/modules/entities/RelatedCrm/lib/lead-request';

/**
 * Кого предлагать связать с новой задачей.
 *
 * Задача — носитель связей, а не их источник: каждую новую задачу task-flow
 * собирает заново, и лид она получает от ТЕКУЩЕЙ задачи цепочки. Значит
 * спрашивать нужно ровно тогда, когда наследовать нечего: текущей задачи нет
 * вовсе (новая цепочка) ИЛИ у текущей задачи лида не указано. Раньше условие
 * смотрело только на факт текущей задачи — дело без заявки молча создавало
 * следующее тоже без заявки, и путь заявки обрывался.
 *
 * Кандидаты — открытые связанные лиды клиента: их бывает несколько (заявка с
 * сайта, повторный лид, холодный), поэтому менеджер отмечает нужные сам.
 */

export interface TaskLeadLinksInput {
    /** Задача, по которой сейчас отчитываются; null — создаётся новая. */
    currentTask: EventTask | null;
    /** План активен: без следующего шага связывать нечего. */
    planActive: boolean;
    /** Связанные лиды клиента (граф связей). */
    leads?: RelatedLead[];
    /**
     * Предлагать только заявки (лиды с «Кодом партнёра») — настройка
     * портала leadLinksRequestsOnly. Нет — все открытые лиды клиента.
     */
    requestsOnly?: boolean;
}

export interface TaskLeadLinksView {
    visible: boolean;
    candidates: RelatedLead[];
}

/**
 * Новая задача унаследует лид от текущей — спрашивать нечего.
 * Тем же правилом гейтится отправка (`plan.relatedLeadIds`).
 */
export const inheritsLeadLink = (
    currentTask: EventTask | null | undefined,
): boolean => getTaskLinks(currentTask).leadIds.length > 0;

export const buildTaskLeadLinksView = ({
    currentTask,
    planActive,
    leads = [],
    requestsOnly = false,
}: TaskLeadLinksInput): TaskLeadLinksView => {
    if (!planActive || inheritsLeadLink(currentTask)) {
        return { visible: false, candidates: [] };
    }

    const candidates = leads.filter(
        lead =>
            isLeadOpen(lead.statusSemanticId) &&
            (!requestsOnly || isRequestLead(lead)),
    );
    return { visible: candidates.length > 0, candidates };
};

export interface LeadLinkDefaultInput {
    currentTask: EventTask | null | undefined;
    planActive: boolean;
    /** Менеджер уже трогал набор — его выбор важнее предвыбора. */
    isTouched: boolean;
    selectedIds: readonly number[];
}

/**
 * Нужно ли перед отправкой самим подобрать заявку для новой задачи.
 *
 * Да — когда новая задача будет (план активен), лид ей наследовать не от
 * кого, а набор пуст и менеджер его не трогал. Пустой набор после ручного
 * снятия галочки — это решение менеджера, его не перебиваем.
 */
export const needsLeadLinkDefault = ({
    currentTask,
    planActive,
    isTouched,
    selectedIds,
}: LeadLinkDefaultInput): boolean =>
    planActive &&
    !inheritsLeadLink(currentTask) &&
    !isTouched &&
    selectedIds.length === 0;

/** Заявка — лид с «Кодом партнёра» (см. entities/RelatedCrm/lib/lead-request). */
export const isRequestLead = (lead: RelatedLead): boolean =>
    hasPartnerCode(lead.regNumber);

/**
 * Что отметить по умолчанию: самая свежая ЗАЯВКА, а если заявок нет — самый
 * свежий открытый лид.
 *
 * Связь нужна почти всегда, и пустые чекбоксы менеджер чаще пролистывал, чем
 * отмечал — путь заявки при этом обрывался молча. Заявка приоритетнее лида:
 * именно её путь нужно продолжить, лид же обычно и есть та самая работа.
 */
export const pickDefaultLeadIds = (candidates: RelatedLead[]): number[] => {
    if (!candidates.length) return [];

    const byFreshness = [...candidates].sort((a, b) =>
        (b.dateCreate ?? '').localeCompare(a.dateCreate ?? ''),
    );
    const best = byFreshness.find(isRequestLead) ?? byFreshness[0];
    return best ? [best.id] : [];
};
