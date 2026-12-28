import { describe, expect, it } from 'vitest';
import oldInit from '../../../catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '../../../catalog';
import { NO_PERSONAL_ALERT_LEVELS, type AlertLevels } from '../../model/alert.types';
import { defaultComposition, violation, type Composition, type CompositionCtx } from '../../model/types';
import {
    alertGroupOf,
    alertToneOf,
    closesNextSteps,
    effectiveAlertLevels,
    toAlertLevel,
} from '../alert-level.util';
import { validateComposition } from '../apply';

/**
 * Строгость предупреждений: две группы, у каждой своё значение. Совет остаётся
 * жёлтым при любой строгости, отказ действия — красным.
 */
const catalog = catalogFromOldInit(oldInit);
const levels = (filling: AlertLevels['filling'], lt: AlertLevels['lt']): AlertLevels => ({ filling, lt });

const weight = violation('weight/mismatch', 'Неправильный вес комплекта', 'warning');
const packet = violation('lt/invalid-packet-weight', 'Платный Legal Tech', 'warning');
const extra = violation('lt-other/empty:1', 'Пакет LT №1: сервисы не выбраны', 'warning');
const advice = violation('lt/free-under-limit', 'можно добавить ещё', 'advice');
const refused = violation('star/required', 'СТАР обязателен');

describe('группа предупреждения', () => {
    it('Legal Tech — оба правила пакетов, остальное — наполнение', () => {
        expect([packet, extra].map(alertGroupOf)).toEqual(['lt', 'lt']);
        expect(
            ['weight/mismatch', 'er-packets/office-count', 'complect/not-changing', 'academy/term-mismatch'].map(
                code => alertGroupOf({ code }),
            ),
        ).toEqual(['filling', 'filling', 'filling', 'filling']);
    });
});

describe('цвет нарушения', () => {
    it('по умолчанию жёлтый, как было', () => {
        expect(alertToneOf(weight)).toBe('warning');
        expect(alertToneOf(packet)).toBe('warning');
    });

    it('строгость своя у каждой группы', () => {
        expect(alertToneOf(weight, levels('errors', 'warnings'))).toBe('error');
        expect(alertToneOf(packet, levels('errors', 'warnings'))).toBe('warning');
        expect(alertToneOf(packet, levels('warnings', 'block'))).toBe('error');
    });

    it('совет жёлтый и при «не пропускать», отказ действия красный и при «предупреждениях»', () => {
        expect(alertToneOf(advice, levels('block', 'block'))).toBe('warning');
        expect(alertToneOf(refused, levels('warnings', 'warnings'))).toBe('error');
    });
});

describe('закрытые следующие шаги', () => {
    it('только «не пропускать» своей группы', () => {
        expect(closesNextSteps(weight, levels('errors', 'block'), 'rules')).toBe(false);
        expect(closesNextSteps(weight, levels('block', 'errors'), 'rules')).toBe(true);
        expect(closesNextSteps(extra, levels('errors', 'block'), 'rules')).toBe(true);
    });

    it('совет и товар «Без правил» дальше пропускают', () => {
        expect(closesNextSteps(advice, levels('block', 'block'), 'rules')).toBe(false);
        expect(closesNextSteps(weight, levels('block', 'block'), 'free')).toBe(false);
    });
});

describe('чья строгость действует', () => {
    it('личная сильнее портальной в обе стороны, без неё портальная', () => {
        const portal = levels('block', 'warnings');
        expect(effectiveAlertLevels(portal, NO_PERSONAL_ALERT_LEVELS)).toEqual(portal);
        expect(effectiveAlertLevels(portal, { filling: 'warnings', lt: null })).toEqual(
            levels('warnings', 'warnings'),
        );
        expect(effectiveAlertLevels(portal, { filling: null, lt: 'errors' })).toEqual(levels('block', 'errors'));
    });

    it('значение настройки: три варианта, остальное не читается', () => {
        expect(['warnings', 'errors', 'block'].map(toAlertLevel)).toEqual(['warnings', 'errors', 'block']);
        expect([undefined, null, '', 'strict', 1].map(toAlertLevel)).toEqual([null, null, null, null, null]);
    });
});

describe('комплект без выбора наполнения', () => {
    const strict = levels('block', 'block');
    const closing = (composition: Composition, ctx: CompositionCtx) =>
        validateComposition(composition, ctx).filter(item => closesNextSteps(item, strict, composition.mode));

    it.each(catalog.complects.universal.map(complect => complect.code))(
        'универсальный %s: выбрали только комплект — дальше пускает',
        code => {
            const complect = catalog.complects.byCode[code]!;
            expect(closing(defaultComposition(complect), { complect, catalog })).toEqual([]);
        },
    );
});
