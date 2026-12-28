import { getComplectRuleFlags } from '../../../../catalog';
import {
    violation,
    type Composition,
    type CompositionCtx,
    type LtPlacement,
    type Rule,
    type RuleResult,
    type RuleViolation,
} from '../../../model/types';
import { addUnique, remove } from '../../utils';
import {
    describeLtPackets,
    isLtFreeNonstandard,
    ltNonstandardFreeText,
    ltPacketHint,
    type LtPacketView,
} from './packets';
import { ltFreeLimit, ltFreeWeight, ltServiceWeight } from './weights';

/**
 * Галочки Legal Tech (легаси fillingLt): менеджер отмечает сервис, система
 * раскладывает. Сначала добираем бесплатные до лимита комплекта, сверх него —
 * в платный пакет. Сняли бесплатный — поднимаем платные с конца; поднимать
 * нечего — место остаётся свободным с предупреждением, замена сервиса не
 * блокируется. Тяжёлый сервис занимает места по весу. Без правил раскладка та
 * же, закреплённый сервис снимается, а сервис можно перенести вручную.
 */

const promoteFromPaid = (
    composition: Composition,
    ctx: CompositionCtx,
): { composition: Composition; promoted: string[] } => {
    const { catalog } = ctx;
    let next = composition;
    let room = ltFreeLimit(ctx.complect, catalog) - ltFreeWeight(composition, catalog);
    const promoted: string[] = [];
    for (const code of [...composition.ltInPacket].reverse()) {
        const weight = ltServiceWeight(code, catalog);
        if (weight > room) continue;
        next = { ...next, lt: addUnique(next.lt, code), ltInPacket: remove(next.ltInPacket, code) };
        room -= weight;
        promoted.push(code);
    }
    return { composition: next, promoted };
};

/** Раскладка без проверок: общая для режима правил и «без правил». */
export const distributeLt = (
    composition: Composition,
    code: string,
    checked: boolean,
    ctx: CompositionCtx,
): { composition: Composition; autoFixes: string[] } => {
    const { catalog } = ctx;
    const limit = ltFreeLimit(ctx.complect, catalog);
    const cleared: Composition = {
        ...composition,
        lt: remove(composition.lt, code),
        ltInPacket: remove(composition.ltInPacket, code),
    };

    if (checked) {
        const fitsFree = ltFreeWeight(cleared, catalog) + ltServiceWeight(code, catalog) <= limit;
        return fitsFree
            ? { composition: { ...cleared, lt: addUnique(cleared.lt, code) }, autoFixes: [] }
            : {
                  composition: { ...cleared, ltInPacket: addUnique(cleared.ltInPacket, code) },
                  autoFixes: limit > 0 ? ['Лимит бесплатных LT исчерпан — сервис добавлен платно'] : [],
              };
    }

    if (!composition.lt.includes(code)) return { composition: cleared, autoFixes: [] };
    const { composition: next, promoted } = promoteFromPaid(cleared, ctx);
    return {
        composition: next,
        autoFixes: promoted.length ? ['Сервис из платного пакета переведён в бесплатные'] : [],
    };
};

export const moveLtService = (composition: Composition, code: string, to: LtPlacement): Composition => {
    const inComposition = composition.lt.includes(code) || composition.ltInPacket.includes(code);
    if (!inComposition) return composition;
    const cleared = {
        ...composition,
        lt: remove(composition.lt, code),
        ltInPacket: remove(composition.ltInPacket, code),
    };
    return to === 'included'
        ? { ...cleared, lt: addUnique(cleared.lt, code) }
        : { ...cleared, ltInPacket: addUnique(cleared.ltInPacket, code) };
};

export const setLtSubtitle = (composition: Composition, code: string, subtitle: string | null): Composition => {
    const { [code]: _previous, ...rest } = composition.ltSubtitles ?? {};
    const trimmed = subtitle?.trim();
    return { ...composition, ltSubtitles: trimmed ? { ...rest, [code]: trimmed } : rest };
};

/**
 * Бесплатная часть: свободные места и пакет, которого нет в каталоге. Пакет
 * бесплатной части ищется по её весу; не нашёлся (у «Офиса» с ЧекДок Премиум
 * вес 6, пакеты 2/4/5/10) — в документах у неё не будет названия пакета, о
 * чём менеджер узнаёт здесь. Формирование это не закрывает: бывают акции с
 * нестандартными пакетами. Оба сообщения — советы: при любой строгости
 * предупреждений жёлтые и шаги не закрывают.
 */
const validateIncludedLt = (packet: LtPacketView, ctx: CompositionCtx): RuleViolation[] => [
    ...(packet.limit && packet.weight < packet.limit
        ? [
              violation(
                  'lt/free-under-limit',
                  `В комплекте «${ctx.complect.title}» бесплатных Legal Tech ${packet.weight} из ${packet.limit}: можно добавить ещё`,
                  'advice',
              ),
          ]
        : []),
    ...(isLtFreeNonstandard(packet)
        ? [violation('lt/free-nonstandard', ltNonstandardFreeText(packet, ctx), 'advice')]
        : []),
];

const PAID_WEIGHT_CODE = 'lt/invalid-packet-weight';
const PAID_LOCKED_CODE = 'lt/locked-packet';

/** Нарушение относится к платному пакету Legal Tech. */
export const isPaidLtViolation = ({ code }: Pick<RuleViolation, 'code'>): boolean =>
    code === PAID_WEIGHT_CODE || code === PAID_LOCKED_CODE;

/** Платный пакет: веса нет в каталоге или вес закрыт для отдела. */
export const validatePaidLt = (packet: LtPacketView): RuleViolation[] => {
    if (packet.status === 'incomplete') {
        return [violation(PAID_WEIGHT_CODE, `Платный Legal Tech. ${ltPacketHint(packet)}`, 'warning')];
    }
    if (packet.status === 'locked') {
        return [
            violation(
                PAID_LOCKED_CODE,
                `Платный Legal Tech: пакет веса ${packet.weight} доступен только сервисному отделу. ${ltPacketHint(packet)}`,
                'warning',
            ),
        ];
    }
    return [];
};

/** Подсветка: бесплатная часть (свободные места, нестандартный вес) и несобранный платный пакет. */
export const validateLt = (composition: Composition, ctx: CompositionCtx): RuleViolation[] =>
    describeLtPackets(composition, ctx).flatMap(packet => {
        if (packet.kind === 'included') return validateIncludedLt(packet, ctx);
        return packet.kind === 'paid' ? validatePaidLt(packet) : [];
    });

export const applyLtToggle = (
    composition: Composition,
    code: string,
    checked: boolean,
    ctx: CompositionCtx,
): RuleResult => {
    const pinned = getComplectRuleFlags(ctx.complect).pinnedLt;
    if (!checked && code === pinned && composition.mode !== 'free') {
        const name = ctx.catalog.services.lt.find(service => service.code === code)?.name ?? code;
        return {
            composition,
            violations: [violation('lt/pinned', `В комплекте «${ctx.complect.title}» сервис «${name}» входит всегда`)],
            autoFixes: [],
        };
    }
    const result = distributeLt(composition, code, checked, ctx);
    return {
        composition: result.composition,
        violations: validateLt(result.composition, ctx),
        autoFixes: result.autoFixes,
    };
};

const settled = (composition: Composition, ctx: CompositionCtx): RuleResult => ({
    composition,
    violations: validateLt(composition, ctx),
    autoFixes: [],
});

export const ltRule: Rule = {
    code: 'lt',
    actions: ['toggleLt', 'moveLt', 'setLtSubtitle'],
    apply: (composition, action, ctx) => {
        switch (action.kind) {
            case 'toggleLt':
                return applyLtToggle(composition, action.code, action.checked, ctx);
            case 'moveLt':
                if (composition.mode !== 'free') {
                    return {
                        composition,
                        violations: [violation('lt/move-needs-free', 'Переносить сервис вручную можно только без правил')],
                        autoFixes: [],
                    };
                }
                return settled(moveLtService(composition, action.code, action.to), ctx);
            case 'setLtSubtitle':
                return settled(setLtSubtitle(composition, action.code, action.subtitle), ctx);
            default:
                return null;
        }
    },
    validate: validateLt,
};
