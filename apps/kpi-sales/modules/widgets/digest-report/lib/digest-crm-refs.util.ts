/**
 * Привязки к CRM в форме Битрикса (`D_15`, `CO_7`, `L_3`, `C_9` — поле
 * UF_CRM_TASK задачи и crmRefs записи KPI) → ссылки на карточки. Названий
 * сущностей в ответе нет — подпись по виду и номеру.
 */
import type { DigestEntityRef } from '@/modules/entities/digest';
import type { CrmEntityKind } from './digest-links.util';

export interface CrmRefLink {
    kind: CrmEntityKind;
    entity: DigestEntityRef;
}

const KIND_BY_PREFIX: Record<string, CrmEntityKind> = {
    D: 'deal',
    CO: 'company',
    L: 'lead',
    C: 'contact',
};

const KIND_LABEL: Record<CrmEntityKind, string> = {
    deal: 'Сделка',
    company: 'Компания',
    lead: 'Лид',
    contact: 'Контакт',
};

/** Порядок показа: сначала клиент (компания, контакт, лид), потом сделка. */
const KIND_ORDER: Record<CrmEntityKind, number> = {
    company: 0,
    contact: 1,
    lead: 2,
    deal: 3,
};

/** Одна привязка; неизвестный вид или не номер — null. */
export const parseCrmRef = (ref: string): CrmRefLink | null => {
    const match = /^([A-Z]+)_(\d+)$/.exec(String(ref ?? '').trim().toUpperCase());
    if (!match) return null;
    const kind = KIND_BY_PREFIX[match[1]!];
    const id = Number(match[2]);
    if (!kind || !Number.isInteger(id) || id <= 0) return null;
    return { kind, entity: { id, title: `${KIND_LABEL[kind]} №${id}` } };
};

/**
 * Привязки списком ссылок: без мусора и повторов, клиент впереди сделки.
 * companyId записи KPI добавляется, если компании нет среди привязок.
 */
export const parseCrmRefs = (
    refs: readonly string[],
    companyId: number | null = null,
): CrmRefLink[] => {
    const all = [...refs, ...(companyId && companyId > 0 ? [`CO_${companyId}`] : [])];
    const seen = new Set<string>();
    const links: CrmRefLink[] = [];
    for (const ref of all) {
        const link = parseCrmRef(ref);
        if (!link) continue;
        const key = `${link.kind}:${link.entity.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        links.push(link);
    }
    return links.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
};
