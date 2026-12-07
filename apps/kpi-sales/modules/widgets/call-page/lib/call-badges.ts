/**
 * Карточка бейджей раскладки «от цели»: две строки плашек — про клиента и
 * про менеджера. Источник — пункты методики с бейджем. Неприменимые,
 * спорные и непроверенные пункты не показываются. Чистые функции.
 */
import type { StatusTone } from '@workspace/april-ui/tones';
import type { CallPageCheckpointDto } from '@/modules/entities/call-page';
import {
    isClientCheckpoint,
    isErrorCheckpoint,
    isVerdictKnown,
} from './call-checkpoint-verdict';
import { CALL_GOAL_LAYOUT_TEXT } from './call-goal-layout.texts';
import { textOrNull } from './call-page-values';

const T = CALL_GOAL_LAYOUT_TEXT.badges;

/** Плашка бейджа; есть подсветка — нажатие ведёт к цитате в разговоре. */
export interface CallBadgePillView {
    key: string;
    text: string;
    tone: StatusTone;
    highlightId: string | null;
    /** Обязательная проверка не выполнена: такие плашки сначала видны не все. */
    notDone: boolean;
}

export interface CallBadgeRows {
    client: CallBadgePillView[];
    manager: CallBadgePillView[];
}

type BadgeSource = Pick<
    CallPageCheckpointDto,
    | 'status'
    | 'mandatory'
    | 'badge'
    | 'highlightId'
    | 'kind'
    | 'subject'
    | 'unchecked'
    | 'disputed'
    | 'dependsOnDisputed'
>;

interface BadgePlace {
    row: keyof CallBadgeRows;
    tone: StatusTone;
    text: string;
    notDone?: true;
}

/**
 * Куда и каким цветом встаёт бейдж пункта с известным вердиктом:
 * - ошибка (о ком угодно) найдена — красная, про менеджера;
 * - пункт о клиенте выполнен — зелёная, про клиента;
 * - проверка менеджера выполнена — зелёная; не выполнена и обязательна —
 *   красная с пометкой «не сделано» (читается и без цвета).
 * Остальное (ошибки нет, клиент не сказал, необязательный пропуск) — null.
 */
function placeBadge(checkpoint: BadgeSource, badge: string): BadgePlace | null {
    const done = checkpoint.status === 'done';
    if (isErrorCheckpoint(checkpoint)) {
        return done ? { row: 'manager', tone: 'destructive', text: badge } : null;
    }
    if (isClientCheckpoint(checkpoint)) {
        return done ? { row: 'client', tone: 'success', text: badge } : null;
    }
    if (done) return { row: 'manager', tone: 'success', text: badge };
    return checkpoint.mandatory
        ? { row: 'manager', tone: 'destructive', text: T.notDone(badge), notDone: true }
        : null;
}

/** Плашки бейджей в порядке пунктов методики. */
export function callBadgeRows(checkpoints: readonly BadgeSource[]): CallBadgeRows {
    const rows: CallBadgeRows = { client: [], manager: [] };
    checkpoints.forEach((checkpoint, index) => {
        const badge = textOrNull(checkpoint.badge);
        if (badge === null || !isVerdictKnown(checkpoint)) return;
        const place = placeBadge(checkpoint, badge);
        if (place === null) return;
        rows[place.row].push({
            key: `${index}:${place.text}`,
            text: place.text,
            tone: place.tone,
            highlightId: checkpoint.highlightId ?? null,
            notDone: place.notDone === true,
        });
    });
    return rows;
}

/** Нет ни одной плашки — карточки нет. */
export const hasBadges = (rows: CallBadgeRows): boolean =>
    rows.client.length > 0 || rows.manager.length > 0;
