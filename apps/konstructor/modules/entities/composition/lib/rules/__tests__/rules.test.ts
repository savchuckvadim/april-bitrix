import { describe, expect, it } from 'vitest';
import oldInit from '../../../../catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit, getComplectRuleFlags, type Catalog } from '../../../../catalog';
import type { Composition, CompositionCtx } from '../../../model/types';
import { defaultComposition } from '../../../model/types';
import { applyAction, validateComposition } from '../../apply';
import { pickUniversalComplect } from '../../weight';
import { COMPOSITION_RULES } from '../registry';

/**
 * Этап 5: правила по флагам комплекта (complect-rule-flags.ts) и добивка
 * против легаси complect-utils.js — free-блоки, noChanged, isChanging,
 * регионы, ЧекДок ×2, Эксперт PRO, подбор универсала по всей линейке.
 */
const catalog = catalogFromOldInit(oldInit);
const complectOf = (code: string) => {
    const complect = catalog.complects.byCode[code];
    if (!complect) throw new Error(`no complect ${code}`);
    return complect;
};
const ctxFor = (code: string, regionCode?: string): CompositionCtx => ({
    complect: complectOf(code),
    catalog,
    regionCode,
});
const compositionFor = (code: string, overrides: Partial<Composition> = {}): Composition => ({
    ...defaultComposition(complectOf(code)),
    ...overrides,
});
const codes = (violations: { code: string }[]) => violations.map(v => v.code);

describe('реестр правил', () => {
    it('каждое действие обрабатывает ровно одно правило, валидаторы без действий есть', () => {
        const kinds = [
            'toggleInfoblock', 'toggleEr', 'toggleErPacket', 'toggleLt', 'toggleFreeBlock',
            'setConsalting', 'toggleStar', 'setAcademy', 'toggleRegion',
            'setRegions', 'toggleRegionWeight', 'removeRegion',
            'addLtOtherPacket', 'removeLtOtherPacket', 'toggleLtOtherService', 'renameLtOtherPacket',
        ] as const;
        for (const kind of kinds) {
            expect(COMPOSITION_RULES.filter(rule => rule.actions.includes(kind))).toHaveLength(1);
        }
        expect(COMPOSITION_RULES.some(rule => rule.actions.length === 0 && rule.validate)).toBe(true);
    });

    it('флаги комплектов: только исключения, лимит LT берётся из данных', () => {
        expect(getComplectRuleFlags(complectOf('buh'))).toEqual({});
        expect(getComplectRuleFlags(complectOf('office'))).toEqual({ erPacketsRequired: 2 });
        expect(getComplectRuleFlags(complectOf('expert'))).toEqual({ pinnedLt: 'ltdisk' });
        expect(getComplectRuleFlags(complectOf('exjobsec'))).toEqual({ ltDefaultsPaid: true });
        expect(getComplectRuleFlags(complectOf('exzak'))).toMatchObject({ withStar: true });
        expect(getComplectRuleFlags(complectOf('classic'))).toEqual({});
    });
});

describe('free-блоки', () => {
    it('online2 не снять, пока в составе арбитражная практика (PROF)', () => {
        const composition = compositionFor('ur', { infoblocks: ['rus', 'la'], freeBlocks: ['online2'] });
        const result = applyAction(
            composition,
            { kind: 'toggleFreeBlock', code: 'online2', checked: false },
            ctxFor('ur'),
        );
        expect(codes(result.violations)).toContain('freeblock/dependency-locked');
        expect(result.composition.freeBlocks).toContain('online2');
    });

    it('без зависимости снимается; в универсале — свободно', () => {
        const prof = applyAction(
            compositionFor('ur', { infoblocks: ['rus'], freeBlocks: ['online2'] }),
            { kind: 'toggleFreeBlock', code: 'online2', checked: false },
            ctxFor('ur'),
        );
        expect(prof.composition.freeBlocks).not.toContain('online2');
        const universal = applyAction(
            compositionFor('classic', { infoblocks: ['rus', 'la'], freeBlocks: ['online2'] }),
            { kind: 'toggleFreeBlock', code: 'online2', checked: false },
            ctxFor('classic'),
        );
        expect(universal.composition.freeBlocks).not.toContain('online2');
    });

    it('включение арбитражной практики добавляет online2, снятие — убирает', () => {
        const on = applyAction(
            compositionFor('ur', { infoblocks: ['rus'] }),
            { kind: 'toggleInfoblock', code: 'la', checked: true },
            ctxFor('ur'),
        );
        expect(on.composition.freeBlocks).toContain('online2');
        const off = applyAction(
            on.composition,
            { kind: 'toggleInfoblock', code: 'la', checked: false },
            ctxFor('ur'),
        );
        expect(off.composition.freeBlocks).not.toContain('online2');
    });
});

describe('«Гарант ЧекФарм» идёт вместе с «ГАРАНТ-ИнФарм»', () => {
    const sample = catalog.infoblocks['online2']!;
    const withChekfarm: Catalog = {
        ...catalog,
        infoblocks: {
            ...catalog.infoblocks,
            chekfarm: { ...sample, code: 'chekfarm', name: 'Гарант ЧекФарм', isShowing: false },
        },
    };
    const ctxWith = (code: string): CompositionCtx => ({ ...ctxFor(code), catalog: withChekfarm });
    const toggleInfarm = (composition: Composition, checked: boolean, ctx: CompositionCtx) =>
        applyAction(composition, { kind: 'toggleInfoblock', code: 'infarm', checked }, ctx);

    it('отметка ИнФарма ставит сервис, снятие убирает', () => {
        const on = toggleInfarm(compositionFor('classic', { infoblocks: ['rus'], freeBlocks: ['praim'] }), true, ctxWith('classic'));
        expect(on.composition.freeBlocks).toEqual(['praim', 'chekfarm']);
        expect(on.autoFixes).toContain('Добавлен сервис «Гарант ЧекФарм»');

        const off = toggleInfarm(on.composition, false, ctxWith('classic'));
        expect(off.composition.freeBlocks).toEqual(['praim']);
        expect(off.autoFixes).toContain('Убран сервис «Гарант ЧекФарм»');
    });

    it('сам сервис снимается и ставится свободно, у ПРОФ тоже', () => {
        for (const complect of ['classic', 'ur']) {
            const before = compositionFor(complect, { infoblocks: ['rus', 'infarm'], freeBlocks: ['chekfarm'] });
            const off = applyAction(before, { kind: 'toggleFreeBlock', code: 'chekfarm', checked: false }, ctxWith(complect));
            expect(codes(off.violations)).not.toContain('freeblock/dependency-locked');
            expect(off.composition.freeBlocks).toEqual([]);
            const on = applyAction(off.composition, { kind: 'toggleFreeBlock', code: 'chekfarm', checked: true }, ctxWith(complect));
            expect(on.composition.freeBlocks).toEqual(['chekfarm']);
        }
    });

    it('сервиса нет в каталоге: состав без него', () => {
        const on = toggleInfarm(compositionFor('classic', { infoblocks: ['rus'], freeBlocks: [] }), true, ctxFor('classic'));
        expect(on.composition.infoblocks).toContain('infarm');
        expect(on.composition.freeBlocks).toEqual([]);
        expect(on.autoFixes).toEqual([]);
    });

    it('другие блоки сервис не трогают', () => {
        const composition = compositionFor('classic', { infoblocks: ['rus', 'infarm'], freeBlocks: ['chekfarm'] });
        const result = applyAction(composition, { kind: 'toggleInfoblock', code: 'pr', checked: true }, ctxWith('classic'));
        expect(result.composition.freeBlocks).toEqual(['chekfarm']);
    });
});

describe('noChanged и неизменяемый комплект', () => {
    it('Эксперт в закупках: «Законодательство России» не снимается', () => {
        const result = applyAction(
            compositionFor('exzak', { infoblocks: ['rus', 'reg', 'fac'] }),
            { kind: 'toggleInfoblock', code: 'rus', checked: false },
            ctxFor('exzak'),
        );
        expect(codes(result.violations)).toContain('infoblock/no-changed');
        expect(result.composition.infoblocks).toContain('rus');
    });

    it('isChanging=false → предупреждение, но изменение проходит', () => {
        const complect = { ...complectOf('buh'), isChanging: false };
        const ctx: CompositionCtx = { complect, catalog };
        const composition = { ...defaultComposition(complect), infoblocks: ['rus'] };
        const result = applyAction(
            composition,
            { kind: 'toggleInfoblock', code: 'ot', checked: true },
            ctx,
        );
        expect(result.composition.infoblocks).toContain('ot');
        const warning = result.violations.find(v => v.code === 'complect/not-changing');
        expect(warning?.level).toBe('warning');
        // дефолтный состав предупреждения не даёт
        expect(codes(validateComposition(defaultComposition(complect), ctx))).not.toContain(
            'complect/not-changing',
        );
    });
});

describe('универсальная линейка: ложные предупреждения', () => {
    const universals = catalog.complects.universal;

    it('в каталоге есть комплекты универсальной линейки', () => {
        expect(universals.length).toBeGreaterThan(1);
    });

    it('неизменяемость из каталога у универсальных комплектов не даёт предупреждения', () => {
        for (const base of universals) {
            const complect = { ...base, isChanging: false };
            const ctx: CompositionCtx = { complect, catalog };
            const composition = { ...defaultComposition(complect), infoblocks: ['rus', 'ot'] };
            expect(codes(validateComposition(composition, ctx))).not.toContain('complect/not-changing');
        }
    });

    it('вес универсального комплекта не даёт weight/mismatch', () => {
        for (const base of universals) {
            const ctx: CompositionCtx = { complect: base, catalog };
            const empty = { ...defaultComposition(base), infoblocks: [], ers: [], erPackets: [] };
            expect(codes(validateComposition(empty, ctx))).not.toContain('weight/mismatch');
        }
    });

    it('ПРОФ с неверным весом по-прежнему получает weight/mismatch', () => {
        const ctx = ctxFor('buh');
        const empty = { ...compositionFor('buh'), infoblocks: [], ers: [], erPackets: [] };
        expect(codes(validateComposition(empty, ctx))).toContain('weight/mismatch');
    });
});

describe('регионы', () => {
    it('тумблер рутового блока кладёт регион клиента в «считать вес»', () => {
        const on = applyAction(
            compositionFor('classic', { infoblocks: ['rus'] }),
            { kind: 'toggleInfoblock', code: 'reg', checked: true },
            ctxFor('classic', 'stv'),
        );
        expect(on.composition.regions).toEqual(['stv']);
        expect(on.composition.regionsUnweighted).toEqual([]);
    });

    it('выключение рутового блока снимает регионы из обоих списков', () => {
        const off = applyAction(
            compositionFor('classic', {
                infoblocks: ['rus', 'reg'],
                regions: ['stv', 'spb'],
                regionsUnweighted: ['msk'],
            }),
            { kind: 'toggleInfoblock', code: 'reg', checked: false },
            ctxFor('classic', 'stv'),
        );
        expect(off.composition.regions).toEqual([]);
        expect(off.composition.regionsUnweighted).toEqual([]);
        expect(off.composition.infoblocks).not.toContain('reg');
    });

    it('добавление региона включает рутовый блок, снятие последнего региона выключает', () => {
        const on = applyAction(
            compositionFor('classic', { infoblocks: ['rus'] }),
            { kind: 'toggleRegion', code: 'stv', checked: true },
            ctxFor('classic'),
        );
        expect(on.composition.infoblocks).toContain('reg');
        expect(on.composition.regions).toEqual(['stv']);
        const off = applyAction(
            on.composition,
            { kind: 'toggleRegion', code: 'stv', checked: false },
            ctxFor('classic'),
        );
        expect(off.composition.regions).toEqual([]);
        expect(off.composition.infoblocks).not.toContain('reg');
    });

    it('блок региона, который комплект не даёт снять, держит последний регион', () => {
        const composition = compositionFor('exzak', { infoblocks: ['rus', 'reg', 'fac'], regions: ['stv'] });
        const result = applyAction(
            composition,
            { kind: 'removeRegion', code: 'stv' },
            ctxFor('exzak'),
        );
        expect(codes(result.violations)).toContain('regions/root-locked');
        expect(result.composition.regions).toEqual(['stv']);
        // замена целиком проходит: регионы не кончаются
        const replaced = applyAction(
            composition,
            { kind: 'setRegions', counted: ['spb'], unweighted: [] },
            ctxFor('exzak'),
        );
        expect(replaced.composition.regions).toEqual(['spb']);
    });
});

describe('LT по флагам', () => {
    it('ЧекДок (вес 2) занимает оба бесплатных слота обычного PROF', () => {
        const result = applyAction(
            compositionFor('buh', { lt: ['ltcheckdocprem'] }),
            { kind: 'toggleLt', code: 'ltsut', checked: true },
            ctxFor('buh'),
        );
        expect(result.composition.lt).toEqual(['ltcheckdocprem']);
        expect(result.composition.ltInPacket).toEqual(['ltsut']);
    });

    it('Эксперт PRO: Гарант Диск не снимается', () => {
        const result = applyAction(
            compositionFor('expert', { lt: ['ltconstructor', 'ltdisk'] }),
            { kind: 'toggleLt', code: 'ltdisk', checked: false },
            ctxFor('expert'),
        );
        expect(codes(result.violations)).toContain('lt/pinned');
        expect(result.composition.lt).toContain('ltdisk');
    });

    it('Эксперт в закупках: ниже лимита — предупреждение, снять можно', () => {
        const result = applyAction(
            compositionFor('exzak', {
                lt: ['ltexcontragent', 'lttender', 'ltcheckdoc', 'ltsemi', 'ltconstructor'],
            }),
            { kind: 'toggleLt', code: 'ltsemi', checked: false },
            ctxFor('exzak'),
        );
        expect(codes(result.violations)).toContain('lt/free-under-limit');
        expect(result.composition.lt).toHaveLength(4);
    });
});

describe('СТАР по флагу', () => {
    it('withStar: тумблер заблокирован; у остальных переключается', () => {
        const locked = applyAction(
            compositionFor('exzak'),
            { kind: 'toggleStar', checked: true },
            ctxFor('exzak'),
        );
        expect(codes(locked.violations)).toContain('star/locked-for-exzak');
        const free = applyAction(
            compositionFor('buh'),
            { kind: 'toggleStar', checked: true },
            ctxFor('buh'),
        );
        expect(free.composition.star).toBe(true);
    });
});

describe('универсал: подбор по весу на всей линейке', () => {
    it('каждый универсальный комплект находится по своему весу; между ступенями — предыдущая', () => {
        const universals = [...catalog.complects.universal].sort((a, b) => a.weight - b.weight);
        expect(universals.length).toBeGreaterThan(3);
        for (const complect of universals) {
            expect(pickUniversalComplect(complect.weight, universals)?.code).toBe(complect.code);
        }
        for (let i = 0; i < universals.length - 1; i++) {
            const between = (universals[i]!.weight + universals[i + 1]!.weight) / 2;
            expect(pickUniversalComplect(between, universals)?.code).toBe(universals[i]!.code);
        }
        expect(pickUniversalComplect(universals[0]!.weight - 0.5, universals)).toBeNull();
        expect(pickUniversalComplect(universals.at(-1)!.weight + 10, universals)?.code).toBe(
            universals.at(-1)!.code,
        );
    });
});
