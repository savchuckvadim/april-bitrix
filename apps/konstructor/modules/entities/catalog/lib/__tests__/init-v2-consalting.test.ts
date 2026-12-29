import { describe, expect, it } from 'vitest';
import type { InitV2Data } from '../../model/dto';
import { catalogFromInitV2 } from '../adapters/from-init-v2';

/** Консалтинг комплекта из init: что входит без доплаты, приходит в codes.consalting. */
const complect = (tag: string, codes: Record<string, string[]>) => ({
    tag,
    name: tag,
    number: 0,
    type: 'prof',
    title: tag,
    fullTitle: tag,
    shortTitle: tag,
    weight: 0,
    isChanging: true,
    withConsalting: false,
    codes: { filling: [], ers: [], packetsEr: [], ersInPacket: [], ...codes },
});

const catalogOf = (prof: unknown[]) =>
    catalogFromInitV2({ complects: { prof, universal: [] }, infoblocks: [] } as unknown as InitV2Data);

describe('init: консалтинг, который входит в комплект', () => {
    it('берётся из codes.consalting', () => {
        const { complects } = catalogOf([complect('glavbuh', { consalting: ['hotline', 'sovex'] })]);
        expect(complects.byCode['glavbuh']!.defaults.consalting).toEqual(['hotline', 'sovex']);
    });

    it('сервер ещё не отдаёт поле или в кэше прежний каталог: пустой список', () => {
        const { complects } = catalogOf([complect('glavbuh', {})]);
        expect(complects.byCode['glavbuh']!.defaults.consalting).toEqual([]);
    });
});
