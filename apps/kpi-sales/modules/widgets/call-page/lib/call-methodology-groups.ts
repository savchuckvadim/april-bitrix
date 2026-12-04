/**
 * Пункты методики по группам для раскладки «от цели»: порядок групп — как
 * прислал сервер, группа без названия и пункты без группы — «Прочие пункты»
 * в конце. У группы — короткая отметка: есть ли невыполненные обязательные
 * проверки и найденные ошибки. Чистые функции.
 */
import type { StatusTone } from '@workspace/april-ui/tones';
import type {
    CallPageCheckpointDto,
    CallPageMethodologyDto,
} from '@/modules/entities/call-page';
import { isErrorCheckpoint, isVerdictKnown } from './call-checkpoint-verdict';
import { groupsOf } from './call-goal-layout';
import { CALL_GOAL_LAYOUT_TEXT } from './call-goal-layout.texts';
import { isNumber, textOrNull } from './call-page-values';

const T = CALL_GOAL_LAYOUT_TEXT.groups;

/** Ключ «Прочих пунктов»; у групп с названием ключ `group:<код>`. */
export const OTHER_GROUP_KEY = 'other';

/** Отметка в заголовке группы. */
export interface CallGroupMark {
    tone: StatusTone;
    text: string;
}

export interface CallMethodologyGroupView {
    key: string;
    title: string;
    checkpoints: CallPageCheckpointDto[];
    mark: CallGroupMark | null;
}

/** Слова об обязательных проверках: с числами — «выполнено 3 из 5». */
const checksText = (done: number, total: number, showNumbers: boolean): string => {
    if (showNumbers) return T.done(done, total);
    return done < total ? T.missed : T.allDone;
};

/**
 * Отметка группы. Считаются только пункты с известным вердиктом:
 * обязательные проверки (выполнено ли всё) и ошибки (найдена ли хоть одна).
 * Числа — только если портал их не выключил. Сказать нечего (в группе
 * только неприменимые, спорные или необязательные пункты) — null.
 */
export function methodologyGroupMark(
    checkpoints: readonly CallPageCheckpointDto[],
    showNumbers: boolean,
): CallGroupMark | null {
    const known = checkpoints.filter(isVerdictKnown);
    const checks = known.filter(item => !isErrorCheckpoint(item) && item.mandatory);
    const done = checks.filter(item => item.status === 'done').length;
    const errors = known.filter(isErrorCheckpoint);
    const errorsFound = errors.filter(item => item.status === 'done').length;

    const parts: string[] = [];
    if (checks.length > 0) parts.push(checksText(done, checks.length, showNumbers));
    if (errorsFound > 0) parts.push(T.errors);
    else if (checks.length === 0 && errors.length > 0) parts.push(T.noErrors);
    if (parts.length === 0) return null;

    const troubled = done < checks.length || errorsFound > 0;
    return { tone: troubled ? 'destructive' : 'success', text: parts.join(' · ') };
}

interface GroupBucket {
    title: string;
    checkpoints: CallPageCheckpointDto[];
}

/**
 * Группы с пунктами по порядку сервера; пустые группы не показываются.
 * Групп в ответе нет или ни одна группа с названием не получила пунктов
 * (всё ушло бы в одни «Прочие пункты») — null: карточка методики рисуется
 * плоским списком, как в полном виде.
 */
export function methodologyGroups(
    methodology: Pick<CallPageMethodologyDto, 'groups' | 'checkpoints' | 'checkpointsTotal'>,
): CallMethodologyGroupView[] | null {
    const groups = groupsOf(methodology);
    if (groups === null) return null;

    const buckets = new Map<string, GroupBucket>();
    for (const group of groups) {
        const title = textOrNull(group.title);
        if (title !== null && !buckets.has(group.code)) {
            buckets.set(group.code, { title, checkpoints: [] });
        }
    }
    const other: CallPageCheckpointDto[] = [];
    for (const checkpoint of methodology.checkpoints) {
        const bucket = checkpoint.group === undefined ? undefined : buckets.get(checkpoint.group);
        (bucket?.checkpoints ?? other).push(checkpoint);
    }

    const views = [...buckets]
        .filter(([, bucket]) => bucket.checkpoints.length > 0)
        .map(([code, bucket]) => ({ key: `group:${code}`, ...bucket }));
    if (views.length === 0) return null;
    if (other.length > 0) views.push({ key: OTHER_GROUP_KEY, title: T.other, checkpoints: other });

    const showNumbers = isNumber(methodology.checkpointsTotal);
    return views.map(view => ({
        ...view,
        mark: methodologyGroupMark(view.checkpoints, showNumbers),
    }));
}
