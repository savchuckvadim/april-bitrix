import { describe, expect, it } from 'vitest';
import { SUPPLY_REPORT_DEAL_FIELDS, SUPPLY_REPORT_DEAL_FIELD_LAYOUT } from '../../model/types';
import { buildDealFieldRows } from '../deal-field-rows.util';

const labelsOf = (rows: { label: string }[][]) => rows.map(row => row.map(field => field.label));

const withoutLabels = (...hidden: string[]) =>
    SUPPLY_REPORT_DEAL_FIELDS.filter(field => !hidden.includes(field.label));

describe('раскладка полей отчёта о поставке строками', () => {
    it('все поля сделки: пары стоят в своих строках в заданном порядке', () => {
        expect(labelsOf(buildDealFieldRows(SUPPLY_REPORT_DEAL_FIELD_LAYOUT, SUPPLY_REPORT_DEAL_FIELDS))).toEqual([
            ['Дата первой оплаты', 'Дата поставки'],
            ['Действие договора с', 'Действие договора по'],
            ['Период в подарок с', 'Период в подарок по'],
            ['Ответственный за получение справочника', 'Телефон ответственного'],
            ['Email для интернет-версии'],
        ]);
    });

    it('раскладка покрывает каждое поле отчёта ровно один раз', () => {
        const codes = SUPPLY_REPORT_DEAL_FIELD_LAYOUT.flat();
        expect([...codes].sort()).toEqual(SUPPLY_REPORT_DEAL_FIELDS.map(field => field.code).sort());
        expect(new Set(codes).size).toBe(codes.length);
    });

    it('порядок полей в списке на раскладку не влияет', () => {
        const reversed = [...SUPPLY_REPORT_DEAL_FIELDS].reverse();
        expect(buildDealFieldRows(SUPPLY_REPORT_DEAL_FIELD_LAYOUT, reversed)).toEqual(
            buildDealFieldRows(SUPPLY_REPORT_DEAL_FIELD_LAYOUT, SUPPLY_REPORT_DEAL_FIELDS),
        );
    });

    it('нет поля пары: строка сжимается, оставшееся поле не уходит в чужую пару', () => {
        const rows = labelsOf(
            buildDealFieldRows(SUPPLY_REPORT_DEAL_FIELD_LAYOUT, withoutLabels('Дата первой оплаты', 'Период в подарок по')),
        );
        expect(rows).toEqual([
            ['Дата поставки'],
            ['Действие договора с', 'Действие договора по'],
            ['Период в подарок с'],
            ['Ответственный за получение справочника', 'Телефон ответственного'],
            ['Email для интернет-версии'],
        ]);
    });

    it('нет обоих полей пары: строка пропадает целиком', () => {
        const rows = labelsOf(
            buildDealFieldRows(SUPPLY_REPORT_DEAL_FIELD_LAYOUT, withoutLabels('Период в подарок с', 'Период в подарок по')),
        );
        expect(rows).toHaveLength(4);
        expect(rows.flat()).not.toContain('Период в подарок с');
    });

    it('нет последнего поля раскладки: остальные строки на месте', () => {
        const rows = labelsOf(
            buildDealFieldRows(SUPPLY_REPORT_DEAL_FIELD_LAYOUT, withoutLabels('Email для интернет-версии')),
        );
        expect(rows).toHaveLength(4);
        expect(rows[3]).toEqual(['Ответственный за получение справочника', 'Телефон ответственного']);
    });

    it('полей нет вовсе: строк нет', () => {
        expect(buildDealFieldRows(SUPPLY_REPORT_DEAL_FIELD_LAYOUT, [])).toEqual([]);
    });

    it('поле, которого раскладка не знает, не теряется и идёт отдельной строкой в конце', () => {
        const extra = { ...SUPPLY_REPORT_DEAL_FIELDS[0]!, code: 'extra_code', label: 'Новое поле' };
        const rows = labelsOf(buildDealFieldRows(SUPPLY_REPORT_DEAL_FIELD_LAYOUT, [...SUPPLY_REPORT_DEAL_FIELDS, extra]));
        expect(rows).toHaveLength(6);
        expect(rows.at(-1)).toEqual(['Новое поле']);
    });

    it('код в двух строках раскладки встречается один раз, по первой', () => {
        const a = { code: 'a', label: 'A' };
        const b = { code: 'b', label: 'B' };
        expect(labelsOf(buildDealFieldRows([['a', 'b'], ['b', 'a']], [a, b]))).toEqual([['A', 'B']]);
    });

    it('без раскладки поля идут по одному в строке: порядок списка сохраняется', () => {
        expect(labelsOf(buildDealFieldRows([], withoutLabels()))).toEqual(
            SUPPLY_REPORT_DEAL_FIELDS.map(field => [field.label]),
        );
    });
});
