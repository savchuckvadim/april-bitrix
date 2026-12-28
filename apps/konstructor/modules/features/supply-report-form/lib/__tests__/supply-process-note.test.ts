import { describe, expect, it } from 'vitest';
import { supplyProcessNote } from '../supply-process-note';

describe('подпись под «Запустить процесс поставки»', () => {
    it.each([
        ['галка снята', { needProcess: false, isLightHandover: true, rpaId: 88 }, null],
        ['заявки ещё нет', { needProcess: true, isLightHandover: false, rpaId: null }, null],
        [
            'открытая заявка обновится',
            { needProcess: true, isLightHandover: false, rpaId: 88 },
            'Заявка № 88 будет обновлена',
        ],
        [
            'передача без заявки: после отчёта окно',
            { needProcess: true, isLightHandover: true, rpaId: 88 },
            'После отчёта откроется окно передачи в отдел сервиса',
        ],
    ])('%s', (_label, input, expected) => {
        expect(supplyProcessNote(input)).toBe(expected);
    });
});
