import { describe, expect, it } from 'vitest';
import type { CreateComplectDto, GetComplectResponseDto } from '@workspace/nest-admin-api';
import {
    buildComplectSubmitData,
    getComplectInfoblockIds,
    getToCreateComplect,
} from './getToCreateComplect.util';

const complect = {
    name: 'Юрист',
    weight: '9',
    infoblocks: [{ id: '11' }, { id: 12 }, { id: undefined }],
} as unknown as GetComplectResponseDto;

describe('getComplectInfoblockIds', () => {
    it('берёт текущие инфоблоки комплекта строками', () => {
        expect(getComplectInfoblockIds(complect)).toEqual(['11', '12']);
    });
    it('пустой состав даёт []', () => {
        expect(getComplectInfoblockIds({} as GetComplectResponseDto)).toEqual([]);
    });
});

describe('getToCreateComplect', () => {
    it('заполняет infoblockIds текущим составом', () => {
        const dto = getToCreateComplect(complect, 'garant' as never, 'prof' as never);
        expect(dto.infoblockIds).toEqual(['11', '12']);
    });
});

describe('buildComplectSubmitData', () => {
    it('сохраняет исходный состав при правке других полей', () => {
        const initial = { infoblockIds: ['11', '12'] } as CreateComplectDto;
        const out = buildComplectSubmitData({ weight: 10 } as unknown as CreateComplectDto, initial);
        expect(out.infoblockIds).toEqual(['11', '12']);
        expect((out as unknown as { weight: number }).weight).toBe(10);
    });
    it('при создании шлёт пустой список', () => {
        expect(buildComplectSubmitData({} as CreateComplectDto).infoblockIds).toEqual([]);
    });
});
