/**
 * Подвкладки дайджеста и разделы, которые догружаются после основы
 * (дайджест по частям). Основа — записи и план дня, звонки — готова в
 * любом ответе с данными, поэтому «По часам», «План дня» и «Лента» от
 * разделов не зависят.
 */
import {
    DIGEST_PRESENTATIONS_SECTION_STATUS,
    DIGEST_SECTION_STATUS,
    type DigestSectionKey,
    type DigestSections,
} from '@/modules/entities/digest';
import type { DigestTabKey } from './digest-tabs';

/**
 * От каких разделов зависит подвкладка — пока любой из них считается, у
 * подписи значок загрузки:
 *  - «Сотрудники» — колонки задач;
 *  - «Рейтинг» — «Ø все» (делитель зависит от «Просрочено сейчас»);
 *  - «Презентации», «Продажи» — сделки дня.
 */
export const DIGEST_TAB_SECTIONS: Record<DigestTabKey, readonly DigestSectionKey[]> = {
    hours: [],
    employees: ['tasks'],
    rating: ['tasks'],
    plan: [],
    presentations: ['presentations'],
    sales: ['presentations'],
    feed: [],
};

interface DigestTabBody {
    section: DigestSectionKey;
    pending: string;
    failed: string;
}

const PRESENTATIONS_BODY: DigestTabBody = {
    section: 'presentations',
    pending: 'Презентации и продажи ещё загружаются…',
    failed: 'Не загрузилось — причина в предупреждениях вверху',
};

/**
 * Подвкладки целиком из одного раздела: пока он не готов, вместо
 * содержимого — «загружается…» (или «не загрузилось»). Остальные
 * показывают основу сразу, а недостающее — «…» в своих ячейках.
 */
export const DIGEST_TAB_BODY: Partial<Record<DigestTabKey, DigestTabBody>> = {
    presentations: PRESENTATIONS_BODY,
    sales: PRESENTATIONS_BODY,
};

/** Подсказка к значку загрузки у подписи подвкладки. */
export const DIGEST_TAB_LOADING_HINT = 'Ещё загружается';

/** Подсказка к «…» там, где число ждёт задачи (колонки задач, «Ø все»). */
export const DIGEST_TASKS_PENDING_HINT = 'Считается вместе с задачами — появится, как только они загрузятся';

/**
 * У подвкладки есть раздел, который ещё считается. `taskColumns` — колонки
 * задач на портале показываются: без них «Сотрудникам» ждать от раздела
 * задач нечего (он считает только «просрочено» для «Ø все»).
 */
export const isDigestTabLoading = (
    tab: DigestTabKey,
    sections: DigestSections,
    taskColumns = true,
): boolean =>
    DIGEST_TAB_SECTIONS[tab].some(
        key =>
            sections[key] === DIGEST_SECTION_STATUS.pending &&
            (taskColumns || tab !== 'employees'),
    );

/**
 * Подвкладка показывает презентации и продажи дня («Презентации»,
 * «Продажи»): пока она открыта, дайджест запрашивается с `now`.
 */
export const isDigestPresentationsTab = (tab: DigestTabKey): boolean =>
    DIGEST_TAB_SECTIONS[tab].includes('presentations');

export type DigestTabBodyState =
    | { kind: 'ready' }
    | { kind: 'pending' | 'failed'; text: string };

/**
 * Что показать в открытой подвкладке: содержимое, «загружается…» или «не
 * загрузилось». `off` — как раньше: содержимое само говорит, что раздел
 * выключен. Отложенные презентации (`deferred`) — тоже «загружается…», не
 * «за день нет»: открытая подвкладка их уже запросила.
 */
export const digestTabBodyState = (
    tab: DigestTabKey,
    sections: DigestSections,
): DigestTabBodyState => {
    const body = DIGEST_TAB_BODY[tab];
    if (!body) return { kind: 'ready' };
    const status = sections[body.section];
    if (
        status === DIGEST_SECTION_STATUS.pending ||
        status === DIGEST_PRESENTATIONS_SECTION_STATUS.deferred
    ) {
        return { kind: 'pending', text: body.pending };
    }
    if (status === DIGEST_SECTION_STATUS.failed) return { kind: 'failed', text: body.failed };
    return { kind: 'ready' };
};
