import type { SwrCacheKey } from '@workspace/api/swr-cache';
import type { AppState } from '@/modules/app/model/AppSlice';
import {
    REPORT_SNAPSHOT_NAME,
    REPORT_SNAPSHOT_VERSION,
    type ReportSnapshotKind,
} from '../consts/report-snapshot.consts';
import type { SnapshotIdentity } from '../model/report-snapshot.types';

/** Поля приложения, от которых зависит, можно ли пользоваться снимком. */
export type SnapshotAppContext = Pick<
    AppState,
    'domain' | 'isPublic' | 'layoutKind' | 'bitrix' | 'viewAs'
>;

/**
 * Чей снимок читать и писать. null — снимком не пользуемся вовсе:
 * - публичная ссылка `/share` (чужие цифры, пользователя нет);
 * - режим «Смотреть как…» (цифры другого человека);
 * - пользователь или портал ещё неизвестны.
 * Пользователь — всегда реальный (bitrix.user): снимок одного человека
 * другому не показывается.
 */
export const resolveSnapshotIdentity = (
    app: SnapshotAppContext,
): SnapshotIdentity | null => {
    if (app.isPublic || app.layoutKind === 'public') return null;
    if (app.viewAs.user) return null;
    const userId = Number(app.bitrix.user?.ID);
    if (!app.domain || !Number.isInteger(userId) || userId <= 0) return null;
    return { domain: app.domain, userId };
};

export const isSameIdentity = (
    a: SnapshotIdentity | null,
    b: SnapshotIdentity | null,
): boolean =>
    a !== null && b !== null && a.domain === b.domain && a.userId === b.userId;

/**
 * Ключ записи: вид и id пользователя — в имени, портал — в домене ключа.
 * Другой пользователь или портал в том же браузере читают свою запись.
 */
export const buildSnapshotStorageKey = (
    kind: ReportSnapshotKind,
    identity: SnapshotIdentity,
): SwrCacheKey => ({
    name: `${REPORT_SNAPSHOT_NAME}:${kind}:${identity.userId}`,
    domain: identity.domain,
    version: REPORT_SNAPSHOT_VERSION,
});
