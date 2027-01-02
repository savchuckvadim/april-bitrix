import { describe, expect, it } from 'vitest';
import { supplyProcessNote, type SupplyProcessNoteInput } from '../supply-process-note';

const PROCESS: SupplyProcessNoteInput = { needProcess: true, isLightHandover: false, rpaId: null, rpaSearch: 'done' };

describe('подпись под «Запустить процесс поставки»', () => {
    it.each<[string, Partial<SupplyProcessNoteInput>, string | null]>([
        ['галка снята', { needProcess: false, isLightHandover: true, rpaId: 88 }, null],
        ['открытая заявка обновится', { rpaId: 88 }, 'Заявка № 88 будет обновлена'],
        ['открытой заявки нет', {}, 'Открытая заявка не найдена: будет создана новая'],
        ['поиск ещё идёт', { rpaSearch: 'pending' }, null],
        [
            'Битрикс не ответил',
            { rpaSearch: 'failed' },
            'Битрикс не ответил, есть ли открытая заявка: сервер проверит это при отправке',
        ],
        [
            'прошлый отчёт создал заявку, поиск до него не удался',
            { rpaId: 88, rpaSearch: 'failed' },
            'Заявка № 88 будет обновлена',
        ],
        [
            'передача без заявки: после отчёта окно',
            { isLightHandover: true, rpaId: 88 },
            'После отчёта откроется окно передачи в отдел сервиса',
        ],
    ])('%s', (_label, input, expected) => {
        expect(supplyProcessNote({ ...PROCESS, ...input })).toBe(expected);
    });
});
