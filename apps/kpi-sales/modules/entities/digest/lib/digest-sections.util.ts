/**
 * Дайджест по частям: состояние разделов ответа и слияние промежуточного
 * ответа с уже показанным. Чистые функции — покрыты vitest без стора.
 */
import {
    DIGEST_SECTION_STATUS,
    type DigestReport,
    type DigestSectionKey,
    type DigestSections,
} from '../model';

const { ready, pending, failed, off } = DIGEST_SECTION_STATUS;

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

/**
 * Показанный раздел есть что держать на экране: посчитан или выключен.
 * У сбоя данных нет — при пересчёте он снова «загружается».
 */
const isKeepable = (status: DigestSections[DigestSectionKey]): boolean =>
    status === ready || status === off;

/**
 * Задачи и «просрочено» (раздел tasks) — из `source`, остальное — из
 * `target`. Сводка «Ø все» — целиком из `source`: суммы и делитель одного
 * состава (делитель зависит от «просрочено»), иначе новые суммы делились бы
 * на прежний состав — числа, которого нет ни в одном ответе. Звонки — из
 * `target`: это основа, у них свой делитель.
 */
const withTasksOf = (target: DigestReport, source: DigestReport): DigestReport => {
    const sourceByUser = new Map(source.employees.map(employee => [employee.userId, employee]));
    return {
        ...target,
        employees: target.employees.map(employee => {
            const shown = sourceByUser.get(employee.userId);
            return shown ? { ...employee, tasks: shown.tasks, expired: shown.expired } : employee;
        }),
        summary: {
            ...source.summary,
            calls: target.summary.calls,
            callsUsersCount: target.summary.callsUsersCount,
        },
        tasksMeta: source.tasksMeta,
    };
};

/**
 * Предупреждения слитого ответа: нового и показанного, которых в новом нет.
 * Бэк не делит предупреждения по разделам, а у нового их ещё нет у
 * разделов, которые считаются. Прежнее предупреждение уже пересчитанной
 * части (основы, задач), которого новая не даёт, может провисеть до итога —
 * это лучше, чем показывать прежние разделы без их предупреждений.
 */
const keptWarnings = (shown: DigestReport, next: DigestReport): string[] => {
    const fresh = new Set(next.warnings);
    return [...next.warnings, ...shown.warnings.filter(warning => !fresh.has(warning))];
};

const parseIso = (value: string | null): number | null => {
    if (!value) return null;
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
};

/** Самое раннее из двух ISO-времён; null и неверная дата не участвуют. */
const earliestIso = (a: string | null, b: string | null): string | null => {
    const aMs = parseIso(a);
    const bMs = parseIso(b);
    if (aMs === null) return bMs === null ? null : b;
    if (bMs === null) return a;
    return bMs < aMs ? b : a;
};

/**
 * «Данные на» слитого ответа — самое раннее из нового ответа и
 * показанного: оставленный раздел не свежее показанного. Показанный
 * посчитан заново (без подписи) — его момент = время сборки, но только
 * если подпись вообще ведётся (у нового она есть): без живого фона подписи
 * не было и нет.
 */
const keptDataAsOf = (shown: DigestReport, next: DigestReport): string | null => {
    const nextAsOf = next.dataAsOf ?? null;
    const shownAsOf = shown.dataAsOf ?? (nextAsOf ? shown.generatedAt : null);
    return earliestIso(nextAsOf, shownAsOf);
};

/**
 * Промежуточный ответ поверх показанного того же ключа (автообновление,
 * «Пересчитать», следующий промежуточный): основа — из нового; раздел,
 * который в новом ещё считается, а показан готовым или выключенным,
 * остаётся прежним до прихода нового — вместе со своей сводкой «Ø все»,
 * обрезкой и предупреждениями. `pending` — у раздела, данных которого для
 * этого ключа ещё нет (в том числе после сбоя). Время сборки — нового
 * ответа, «Данные на» — самое раннее из нового и оставленного.
 */
export const mergeDigestPartial = (
    shown: DigestReport | null,
    next: DigestReport,
): DigestReport => {
    if (!shown) return next;
    const nextSections = digestSectionsOf(next);
    const shownSections = digestSectionsOf(shown);
    // Держим только посчитанное или выключенное (isKeepable): сбой и
    // отложенные (deferred) презентации — без данных, их не держим.
    const keep = (key: DigestSectionKey) =>
        nextSections[key] === pending && isKeepable(shownSections[key]);
    const keepTasks = keep('tasks');
    const keepPresentations = keep('presentations');
    if (!keepTasks && !keepPresentations) return next;

    const merged = keepTasks ? withTasksOf(next, shown) : next;
    return {
        ...merged,
        presentations: keepPresentations ? shown.presentations : merged.presentations,
        truncated:
            merged.truncated ||
            (keepPresentations && shown.presentations?.truncated === true),
        warnings: keptWarnings(shown, next),
        dataAsOf: keptDataAsOf(shown, next),
        sections: {
            tasks: keepTasks ? shownSections.tasks : nextSections.tasks,
            presentations: keepPresentations
                ? shownSections.presentations
                : nextSections.presentations,
        },
    };
};
