import { describe, expect, it } from 'vitest';
import { initialRecipientInn, nextRecipientInn } from '../recipient-inn.util';

const ORG = '7707083893';
const OTHER = '5001007329';
const TYPED = '500100732259';

describe('nextRecipientInn', () => {
    it('реквизит с ИНН ведёт: поле «Кому» получает его ИНН, что бы в нём ни стояло', () => {
        expect(
            nextRecipientInn({ recipientInn: TYPED, requisiteInn: ORG, currentInn: ORG, previousInn: ORG }),
        ).toBe(ORG);
        expect(
            nextRecipientInn({ recipientInn: '', requisiteInn: ORG, currentInn: ORG, previousInn: null }),
        ).toBe(ORG);
    });

    it('поле уже совпадает с ИНН реквизита — менять нечего', () => {
        expect(
            nextRecipientInn({ recipientInn: ORG, requisiteInn: ORG, currentInn: ORG, previousInn: OTHER }),
        ).toBeNull();
    });

    it('сменили тип клиента, реквизитов у нового типа нет: ИНН прежнего реквизита из поля уходит', () => {
        expect(
            nextRecipientInn({ recipientInn: ORG, requisiteInn: null, currentInn: null, previousInn: ORG }),
        ).toBe('');
    });

    it('текущего ИНН не стало, а в поле своё значение менеджера — оно остаётся', () => {
        expect(
            nextRecipientInn({ recipientInn: TYPED, requisiteInn: null, currentInn: null, previousInn: ORG }),
        ).toBeNull();
    });

    it('реквизита нет, текущий ИНН не менялся — ручной ввод не трогаем', () => {
        expect(
            nextRecipientInn({ recipientInn: TYPED, requisiteInn: null, currentInn: null, previousInn: null }),
        ).toBeNull();
        expect(
            nextRecipientInn({ recipientInn: TYPED, requisiteInn: null, currentInn: ORG, previousInn: ORG }),
        ).toBeNull();
    });

    it('менеджер заменил ИНН сам: замена держится, пока реквизит тот же', () => {
        expect(
            nextRecipientInn({
                recipientInn: TYPED,
                requisiteInn: ORG,
                currentInn: ORG,
                previousInn: ORG,
                previousRequisiteInn: ORG,
                manual: true,
            }),
        ).toBeNull();
    });

    it('после замены выбрали реквизит с другим ИНН: поле берёт его', () => {
        expect(
            nextRecipientInn({
                recipientInn: TYPED,
                requisiteInn: OTHER,
                currentInn: OTHER,
                previousInn: ORG,
                previousRequisiteInn: ORG,
                manual: true,
            }),
        ).toBe(OTHER);
    });

    it('реквизита нет, текущим стал ИНН компании — поле идёт за ним', () => {
        expect(
            nextRecipientInn({ recipientInn: '', requisiteInn: null, currentInn: OTHER, previousInn: null }),
        ).toBe(OTHER);
    });
});

describe('initialRecipientInn', () => {
    it('текущий ИНН клиента важнее записанного в сделке', () => {
        expect(initialRecipientInn({ currentInn: ORG, storedInn: OTHER, otherRequisiteInns: [] })).toBe(ORG);
    });

    it('текущего нет: берём записанный в сделке или компании', () => {
        expect(initialRecipientInn({ currentInn: null, storedInn: OTHER, otherRequisiteInns: [ORG] })).toBe(OTHER);
    });

    it('записанный ИНН остался от другого реквизита — поле пустое', () => {
        expect(initialRecipientInn({ currentInn: null, storedInn: ORG, otherRequisiteInns: [ORG] })).toBe('');
    });

    it('нигде нет — пусто', () => {
        expect(initialRecipientInn({ currentInn: null, storedInn: '', otherRequisiteInns: [] })).toBe('');
    });
});
