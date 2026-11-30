import { RQ_ITEM_CODE, RQ_TYPE, type RqBundle, type RqRecord } from '../model/types';

/** Группы пакета реквизитов: тип пресета на бэке (бюджетники лежат в «организациях»). */
const TYPED_GROUPS = [RQ_TYPE.ORGANIZATION, RQ_TYPE.IP, RQ_TYPE.FIZ] as const;

/**
 * ИНН сохранённого реквизита (поле `inn`). Шаблон (bx_id -1) реквизитом ещё
 * не является: его ИНН пуст, а черновик живёт отдельно, в `creating`.
 */
export const getRqInn = (rq: RqRecord | null | undefined): string | null => {
    if (!rq || rq.bx_id <= 0) return null;
    const field = (rq.fields ?? []).find(item => item.code === RQ_ITEM_CODE.INN);
    if (!field || field.type === 'select' || field.type === 'file') return null;
    const value = typeof field.value === 'string' ? field.value.trim() : '';
    return value || null;
};

/**
 * ИНН остальных сохранённых реквизитов компании, всех типов клиента, без
 * текущего реквизита. По ним видно, что ИНН в компании остался от реквизита
 * другого типа.
 */
export const collectOtherRqInns = (
    bundle: RqBundle | null | undefined,
    current: RqRecord | null | undefined,
): string[] => {
    if (!bundle) return [];
    const currentId = current && current.bx_id > 0 ? Number(current.bx_id) : null;
    const inns = TYPED_GROUPS.flatMap(group =>
        (bundle[group]?.items ?? [])
            .filter(record => Number(record.bx_id) !== currentId)
            .map(getRqInn),
    );
    return [...new Set(inns.filter((inn): inn is string => inn !== null))];
};
