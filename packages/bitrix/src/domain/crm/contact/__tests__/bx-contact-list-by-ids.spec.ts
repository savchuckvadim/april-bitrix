/**
 * contact.listByIds: чанки по 50 id (фильтр ID — IN), один чанк — обычный
 * вызов, больше — батч; порядок строк как у запрошенных id; неполный ответ —
 * ошибка.
 */
import { describe, expect, it, vi } from 'vitest';
import type { BitrixBaseApi } from '../../../../core/base/bitrix-base-api';
import { BxContactService } from '../services/bx-contact.service';
import type { IBXContact } from '../interface/bx-contact.interface';

interface FakeCommand {
    method: string;
    params: { filter: { ID: number[] }; select?: string[] };
}

/** Живой cmdBatch и портал, в котором есть контакты с ID из `existing`. */
const createFake = (
    existing: (id: number) => boolean,
    options: { batchEnvelope?: 'flat' | 'dev'; failBatch?: boolean } = {},
) => {
    const cmdBatch: Record<string, FakeCommand> = {};
    const listRows = (ids: number[]): IBXContact[] =>
        ids.filter(existing).map(id => ({ ID: String(id), NAME: `К${id}` }));

    const callType = vi.fn(
        async (
            _namespace: string,
            _entity: string,
            _method: string,
            data: { filter: { ID: number[] } },
        ) => ({ result: listRows(data.filter.ID) }),
    );
    const addCmdBatchType = vi.fn(
        (
            cmd: string,
            namespace: string,
            entity: string,
            method: string,
            data: FakeCommand['params'],
        ) => {
            if (!cmdBatch[cmd]) {
                cmdBatch[cmd] = {
                    method: `${namespace}.${entity}.${method}`,
                    params: data,
                };
            }
        },
    );
    const callBatch = vi.fn(async (): Promise<unknown> => {
        if (options.failBatch) throw new Error('batch упал');
        const result: Record<string, IBXContact[]> = {};
        for (const [cmd, command] of Object.entries(cmdBatch)) {
            result[cmd] = listRows(command.params.filter.ID);
            delete cmdBatch[cmd];
        }
        // dev-режим через бэк отдаёт массив чанков с конвертом
        return options.batchEnvelope === 'dev' ? [{ result }] : result;
    });

    const api = {
        callType,
        addCmdBatchType,
        getCmdBatch: () => cmdBatch,
        callBatch,
    } as unknown as BitrixBaseApi;
    const service = new BxContactService();
    service.init(api);
    return { service, callType, addCmdBatchType, callBatch, cmdBatch };
};

const range = (count: number, from = 1) =>
    Array.from({ length: count }, (_, index) => from + index);

describe('BxContactService.listByIds', () => {
    it('пустой список — без обращений к порталу', async () => {
        const fake = createFake(() => true);
        await expect(fake.service.listByIds([])).resolves.toEqual([]);
        await expect(
            fake.service.listByIds([0, '', null, undefined, 'x', -3]),
        ).resolves.toEqual([]);
        expect(fake.callType).not.toHaveBeenCalled();
        expect(fake.callBatch).not.toHaveBeenCalled();
    });

    it('до 50 id — один обычный вызов с фильтром ID (IN) и select', async () => {
        const fake = createFake(() => true);
        const rows = await fake.service.listByIds(
            ['7', 3, 7, '5'],
            ['ID', 'NAME', 'PHONE'],
        );

        expect(fake.callType).toHaveBeenCalledTimes(1);
        expect(fake.callType).toHaveBeenCalledWith('crm', 'contact', 'list', {
            filter: { ID: [7, 3, 5] },
            select: ['ID', 'NAME', 'PHONE'],
            start: -1,
        });
        expect(fake.callBatch).not.toHaveBeenCalled();
        // порядок запрошенных id, дубль схлопнут
        expect(rows.map(row => row.ID)).toEqual(['7', '3', '5']);
    });

    it('ровно 50 id помещаются в одну страницу', async () => {
        const fake = createFake(() => true);
        const rows = await fake.service.listByIds(range(50));
        expect(fake.callType).toHaveBeenCalledTimes(1);
        expect(fake.callBatch).not.toHaveBeenCalled();
        expect(rows).toHaveLength(50);
    });

    it('51 id и больше — чанки по 50 одним батчем, порядок сохраняется', async () => {
        const fake = createFake(() => true);
        const ids = range(120, 1000).reverse();
        const rows = await fake.service.listByIds(ids, ['ID', 'NAME']);

        expect(fake.callType).not.toHaveBeenCalled();
        expect(fake.callBatch).toHaveBeenCalledTimes(1);
        const commands = fake.addCmdBatchType.mock.calls.map(call => ({
            cmd: call[0],
            method: `${call[1]}.${call[2]}.${call[3]}`,
            size: call[4].filter.ID.length,
            select: call[4].select,
        }));
        expect(commands).toEqual([
            { cmd: 'contact_list_0', method: 'crm.contact.list', size: 50, select: ['ID', 'NAME'] },
            { cmd: 'contact_list_1', method: 'crm.contact.list', size: 50, select: ['ID', 'NAME'] },
            { cmd: 'contact_list_2', method: 'crm.contact.list', size: 20, select: ['ID', 'NAME'] },
        ]);
        expect(rows.map(row => Number(row.ID))).toEqual(ids);
    });

    it('контакт без прав или удалённый выпадает из результата', async () => {
        const fake = createFake(id => id % 2 === 0);
        const rows = await fake.service.listByIds(range(120));
        expect(rows).toHaveLength(60);
        expect(rows.every(row => Number(row.ID) % 2 === 0)).toBe(true);
    });

    it('больше 2500 контактов — следующий батч, нумерация команд с нуля', async () => {
        const fake = createFake(() => true);
        const rows = await fake.service.listByIds(range(2600));

        expect(fake.callBatch).toHaveBeenCalledTimes(2);
        const names = fake.addCmdBatchType.mock.calls.map(call => call[0]);
        expect(names).toHaveLength(52);
        expect(names[0]).toBe('contact_list_0');
        expect(names[49]).toBe('contact_list_49');
        expect(names[50]).toBe('contact_list_0');
        expect(names[51]).toBe('contact_list_1');
        expect(rows).toHaveLength(2600);
    });

    it('ответ dev-режима (массив чанков с конвертом) разбирается так же', async () => {
        const fake = createFake(() => true, { batchEnvelope: 'dev' });
        const rows = await fake.service.listByIds(range(75));
        expect(rows).toHaveLength(75);
    });

    it('упавший батч вычищает свои ключи, следующий вызов работает', async () => {
        const failing = createFake(() => true, { failBatch: true });
        await expect(failing.service.listByIds(range(75))).rejects.toThrow(
            'batch упал',
        );
        expect(Object.keys(failing.cmdBatch)).toEqual([]);

        const ok = createFake(() => true);
        await expect(ok.service.listByIds(range(75))).resolves.toHaveLength(75);
    });

    it('нет ответа на чанк: поднимается ошибка', async () => {
        const fake = createFake(() => true);
        fake.callBatch.mockImplementationOnce(async () => {
            for (const cmd of Object.keys(fake.cmdBatch)) delete fake.cmdBatch[cmd];
            return { contact_list_0: [{ ID: '1' }] };
        });
        await expect(fake.service.listByIds(range(75))).rejects.toThrow(
            'нет ответа на часть выборки',
        );
    });
});
