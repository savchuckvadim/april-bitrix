/**
 * Презентации дайджеста по требованию: с каким режимом уходит запрос и надо
 * ли догрузить отложенные презентации. Чистые функции — покрыты vitest без
 * стора.
 */
import {
    DIGEST_PRESENTATIONS_MODE,
    DIGEST_PRESENTATIONS_SECTION_STATUS,
    type DigestPresentationsMode,
    type DigestReport,
} from '../model';
import type { DigestState } from '../model/digest-slice';
import { digestSectionsOf } from './digest-sections.util';

/**
 * Режим запроса: `now` — подвкладка «Презентации»/«Продажи» открыта или уже
 * открывалась для этого дня (автообновление держит их свежими); иначе
 * `onDemand` — бэк отдаст их, только если они уже готовы.
 */
export const digestPresentationsModeOf = (
    digest: Pick<DigestState, 'date' | 'presentationsOpen' | 'presentationsDays'>,
): DigestPresentationsMode =>
    digest.presentationsOpen || digest.presentationsDays.includes(digest.date)
        ? DIGEST_PRESENTATIONS_MODE.now
        : DIGEST_PRESENTATIONS_MODE.onDemand;

/** Презентации в ответе отложены: по требованию не считались, данных нет. */
export const isDigestPresentationsDeferred = (report: DigestReport | null): boolean =>
    report !== null &&
    digestSectionsOf(report).presentations === DIGEST_PRESENTATIONS_SECTION_STATUS.deferred;

/**
 * Пора догрузить презентации: подвкладка открыта, на экране они отложены,
 * а запрос не в работе (итог или ошибка). Так ловится и ответ, ушедший до
 * открытия вкладки, и итог чужой задачи `onDemand`, пришедший вместо
 * ожидаемого `now` (бэк просит в этом случае повторить запрос).
 */
export const needsDigestPresentations = (
    digest: Pick<DigestState, 'presentationsOpen' | 'status' | 'data'>,
): boolean =>
    digest.presentationsOpen &&
    (digest.status === 'ready' || digest.status === 'error') &&
    isDigestPresentationsDeferred(digest.data);
