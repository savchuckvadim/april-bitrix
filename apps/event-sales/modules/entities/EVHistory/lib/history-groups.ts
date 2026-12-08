import type {
    EVHistoryGroupState,
    EVHistoryRecord,
} from '../model/history-record.type';

/** Группа для режима «по сущностям»: записи без повторов между группами. */
export interface HistoryEntityGroup {
    group: EVHistoryGroupState;
    records: EVHistoryRecord[];
    /** Сколько записей группы скрыто как повторы из групп выше. */
    hiddenDuplicates: number;
}

/** Свежие сверху; запись без даты — вниз. */
export const byDateDesc = (a: EVHistoryRecord, b: EVHistoryRecord): number =>
    (b.dateTs ?? 0) - (a.dateTs ?? 0);

/**
 * Группы «по сущностям»: запись, уже показанная в группе выше, в нижней не
 * повторяется (считается в `hiddenDuplicates`); внутри группы — свежие
 * сверху (08.12.2026: старые были наверху). Пустая группа остаётся, только
 * если у неё есть что догрузить.
 */
export const buildHistoryEntityGroups = (
    groups: readonly EVHistoryGroupState[],
    records: Readonly<Record<number, EVHistoryRecord>>,
): HistoryEntityGroup[] => {
    const seen = new Set<number>();
    return groups
        .map(group => {
            const own: EVHistoryRecord[] = [];
            let hidden = 0;
            for (const id of group.ids) {
                const record = records[id];
                if (!record) continue;
                if (seen.has(id)) {
                    hidden += 1;
                    continue;
                }
                seen.add(id);
                own.push(record);
            }
            own.sort(byDateDesc);
            return { group, records: own, hiddenDuplicates: hidden };
        })
        .filter(item => item.records.length > 0 || item.group.next !== null);
};
