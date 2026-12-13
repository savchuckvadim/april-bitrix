import { describe, expect, it } from 'vitest';
import { bytesLabel, dateLabel, isConfirmed, rowsLabel, sharePercent } from './db-tables-format';

describe('db-tables-format', () => {
    it('показывает размер в подходящих единицах', () => {
        expect(bytesLabel(0)).toBe('0 Б');
        expect(bytesLabel(512)).toBe('512 Б');
        expect(bytesLabel(112 * 1024 * 1024)).toBe('112 МБ');
        expect(bytesLabel(5.6 * 1024 ** 3)).toBe('5,6 ГБ');
    });

    it('округляет число строк', () => {
        expect(rowsLabel(4_700_000)).toBe('≈ 4,7 млн');
        expect(rowsLabel(12_400)).toBe('≈ 12 тыс.');
        expect(rowsLabel(15)).toBe('15');
    });

    it('дата по Москве, пустая — прочерк', () => {
        expect(dateLabel('2024-10-26T22:30:00.000Z')).toBe('27.10.2024');
        expect(dateLabel(null)).toBe('—');
    });

    it('доля от базы, пустая база — ноль', () => {
        expect(sharePercent(5_600, 7_200)).toBe(78);
        expect(sharePercent(1, 0)).toBe(0);
    });

    it('подтверждение — только точный ключ', () => {
        expect(isConfirmed(' telescope ', 'telescope')).toBe(true);
        expect(isConfirmed('Telescope', 'telescope')).toBe(false);
        expect(isConfirmed('да', 'telescope')).toBe(false);
    });
});
