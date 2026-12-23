/**
 * Дайджест по частям: состояние разделов ответа и слияние промежуточного
 * ответа с уже показанным. Чистые функции — покрыты vitest без стора.
 */
import {
    DIGEST_PRESENTATIONS_SECTION_STATUS,
    DIGEST_SECTION_STATUS,
    type DigestReport,
    type DigestSectionKey,
    type DigestSections,
} from '../model';

const { ready, pending, failed } = DIGEST_SECTION_STATUS;

/** Разделы, которые считаются после основы (порядок — как на бэке). */
export const DIGEST_SECTION_KEYS: readonly DigestSectionKey[] = ['tasks', 'presentations'];

/**
 * Разделы ответа. Нет поля — старый бэк или конверт, записанный до
 * выкладки: всё посчитано; презентации null — тогда это сбой выборки.
 */
export const digestSectionsOf = (report: DigestReport): DigestSections =>
    report.sections ?? {
        tasks: ready,
        presentations: report.presentations === null ? failed : ready,
    };

/** Есть ли разделы, которые ещё считаются. */
export const hasPendingSections = (sections: DigestSections): boolean =>
    DIGEST_SECTION_KEYS.some(key => sections[key] === pending);

/**
 * Разделы для показа: пока запрос в работе, «ещё считается» остаётся;
 * запрос закончился без них (ошибка расчёта) — «не загрузилось», а не
 * вечная загрузка.
 */
export const settleDigestSections = (
    sections: DigestSections,
    inFlight: boolean,
): DigestSections => {
    if (inFlight || !hasPendingSections(sections)) return sections;
    return {
        tasks: sections.tasks === pending ? failed : sections.tasks,
        presentations: sections.presentations === pending ? failed : sections.presentations,
    };
};

/**
 * Ответ собран раньше показанного — опоздавший (ответ опроса после итога,
 * промежуточный после следующего): не откатываем. Сравнение — по времени
 * сервера; неверная дата — не старше.
 */
export const isOlderDigest = (next: DigestReport, shown: DigestReport | null): boolean => {
    if (!shown) return false;
    const nextAt = Date.parse(next.generatedAt);
    const shownAt = Date.parse(shown.generatedAt);
    return Number.isFinite(nextAt) && Number.isFinite(shownAt) && nextAt < shownAt;
};

/** Задачи и «просрочено» (раздел tasks) — из `source`, остальное — из `target`. */
const withTasksOf = (target: DigestReport, source: DigestReport): DigestReport => {
    const sourceByUser = new Map(source.employees.map(employee => [employee.userId, employee]));
    return {
        ...target,
        employees: target.employees.map(employee => {
            const shown = sourceByUser.get(employee.userId);
            return shown ? { ...employee, tasks: shown.tasks, expired: shown.expired } : employee;
        }),
        summary: {
            ...target.summary,
            usersCount: source.summary.usersCount,
            tasks: source.summary.tasks,
            totals: { ...target.summary.totals, expired: source.summary.totals.expired },
        },
        tasksMeta: source.tasksMeta,
    };
};

/**
 * Промежуточный ответ поверх показанного того же ключа (автообновление,
 * «Пересчитать», следующий промежуточный): основа — из нового; раздел,
 * который в новом ещё считается, а показан готовым (или выключенным, или
 * со сбоем), остаётся прежним до прихода нового. `pending` — только у
 * раздела, данных которого для этого ключа ещё не было. «Данные на» и
 * время сборки — нового ответа (по ним подпись сверяет основу).
 */
export const mergeDigestPartial = (
    shown: DigestReport | null,
    next: DigestReport,
): DigestReport => {
    if (!shown) return next;
    const nextSections = digestSectionsOf(next);
    const shownSections = digestSectionsOf(shown);
    // Отложенные (deferred) презентации — тоже без данных: не держим.
    const keep = (key: DigestSectionKey) =>
        nextSections[key] === pending &&
        shownSections[key] !== pending &&
        shownSections[key] !== DIGEST_PRESENTATIONS_SECTION_STATUS.deferred;
    const keepTasks = keep('tasks');
    const keepPresentations = keep('presentations');
    if (!keepTasks && !keepPresentations) return next;

    const merged = keepTasks ? withTasksOf(next, shown) : next;
    return {
        ...merged,
        presentations: keepPresentations ? shown.presentations : merged.presentations,
        sections: {
            tasks: keepTasks ? shownSections.tasks : nextSections.tasks,
            presentations: keepPresentations
                ? shownSections.presentations
                : nextSections.presentations,
        },
    };
};
