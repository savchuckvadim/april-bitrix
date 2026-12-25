import {
    isLtFreeNonstandard,
    ltNonstandardFreeText,
    ltPacketHint,
    type LtPacketView,
    type LtPacketsCtx,
} from '@/modules/entities/composition';

export interface LtPacketLine {
    id: string;
    label: string;
    title: string;
    note: string;
    isWarning: boolean;
    /** Что не так с пакетом целиком: подсказка у строки, открывается сама */
    hint: string | null;
}

const noteOf = (packet: LtPacketView): string => {
    if (isLtFreeNonstandard(packet)) return `нет пакета веса ${packet.limit || packet.weight}`;
    if (packet.kind === 'included' && packet.limit) return `${packet.weight} из ${packet.limit}`;
    if (packet.status === 'empty') return 'сервисы не выбраны';
    if (packet.status === 'incomplete' || packet.status === 'locked') return ltPacketHint(packet);
    return `вес ${packet.weight}`;
};

/** Полоса пакетов: что входит бесплатно, что платно и что поправить в несобранном. */
export const describeLtPacketLines = (
    packets: LtPacketView[],
    ctx: Pick<LtPacketsCtx, 'catalog' | 'complect'>,
): LtPacketLine[] => {
    let extraNumber = 0;
    return packets.map(packet => {
        if (packet.kind === 'extra') extraNumber += 1;
        const nonstandard = isLtFreeNonstandard(packet);
        return {
            id: packet.id,
            label:
                packet.kind === 'included'
                    ? 'В комплекте'
                    : packet.kind === 'paid'
                      ? 'Платный'
                      : `Доп. пакет №${extraNumber}`,
            title: packet.title,
            note: noteOf(packet),
            isWarning: packet.status !== 'ok' || nonstandard,
            hint: nonstandard ? ltNonstandardFreeText(packet, ctx) : null,
        };
    });
};

/** Строка пакета одной фразой: «Платный. Пакет LT не собран — сервисы не выбраны». */
export const ltPacketLineText = (line: LtPacketLine): string => `${line.label}. ${line.title} — ${line.note}`;

/** Плашка пакетов над галочками LT: одна строка на месте, полный текст — в подсказке. */
export interface LtPacketsStripView {
    /** Весь список одной строкой: на плашке обрезается многоточием */
    text: string;
    /** Тот же список построчно (id пакета и фраза) — для подсказки по наведению */
    items: { id: string; text: string }[];
    /** Что не так с пакетами целиком: подсказка с ним открывается сама; null — открывается только наведением */
    hint: string | null;
    /** Хоть один пакет требует внимания */
    isWarning: boolean;
}

const LT_STRIP_SEPARATOR = ' · ';

/**
 * Плашка держит место в одну строку и тогда, когда пакетов нет (пустой текст):
 * появление и исчезновение пакетов не сдвигает галочки. Несколько пакетов —
 * через точку в одну строку, в подсказке весь список.
 */
export const describeLtPacketsStrip = (lines: LtPacketLine[]): LtPacketsStripView => {
    const items = lines.map(line => ({ id: line.id, text: ltPacketLineText(line) }));
    const hints = lines.flatMap(line => (line.hint ? [line.hint] : []));
    return {
        text: items.map(item => item.text).join(LT_STRIP_SEPARATOR),
        items,
        hint: hints.length ? hints.join('\n') : null,
        isWarning: lines.some(line => line.isWarning),
    };
};
