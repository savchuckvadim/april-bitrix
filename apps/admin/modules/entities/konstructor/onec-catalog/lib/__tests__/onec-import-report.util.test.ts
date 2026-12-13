import { describe, expect, it } from 'vitest';
import type { OnecImportReport, OnecImportSection } from '../../model';
import {
    entityLabel,
    importStepHint,
    importTotals,
    sectionHasChanges,
    totalsBadges,
} from '../onec-import-report.util';

const section = (over: Partial<OnecImportSection> = {}): OnecImportSection => ({
    catalog: 'размещение',
    created: 0,
    updated: 0,
    removed: 0,
    restored: 0,
    unchanged: 0,
    ...over,
});

const report = (sections: OnecImportSection[]): OnecImportReport => ({
    dryRun: true,
    sections,
    unknownCatalogs: [],
    skipped: [],
    movedMappings: [],
});

describe('отчёт загрузки справочников 1С', () => {
    it('справочник без добавленных, изменённых, удалённых и вернувшихся — без изменений', () => {
        expect(sectionHasChanges(section({ unchanged: 10 }))).toBe(false);
        expect(sectionHasChanges(section({ restored: 1 }))).toBe(true);
    });

    it('складывает счётчики по справочникам', () => {
        const totals = importTotals(
            report([
                section({ created: 25, updated: 4, removed: 4, unchanged: 51 }),
                section({ catalog: 'носитель', restored: 1, unchanged: 19 }),
            ]),
        );
        expect(totals).toEqual({
            created: 25,
            updated: 4,
            removed: 4,
            restored: 1,
            unchanged: 70,
            hasChanges: true,
        });
    });

    it('после проверки бейджи говорят «будет», после записи — о сделанном; нули скрыты', () => {
        const totals = importTotals(report([section({ created: 2, unchanged: 3 })]));
        expect(totalsBadges(totals, false).map(badge => badge.label)).toEqual([
            'будет добавлено: 2',
            'без изменений: 3',
        ]);
        expect(totalsBadges(totals, true).map(badge => badge.label)).toEqual([
            'добавлено: 2',
            'без изменений: 3',
        ]);
    });

    it('файл без изменений помечается отдельным бейджем', () => {
        const totals = importTotals(report([section({ unchanged: 5 })]));
        expect(totalsBadges(totals, false).map(badge => badge.key)).toEqual(['unchanged', 'same']);
    });

    it('подсказка шага ведёт от выбора файла к сохранению', () => {
        const base = { hasFile: true, isChecked: false, hasChanges: false, applied: false };
        expect(importStepHint({ ...base, hasFile: false })).toMatch(/Выберите/);
        expect(importStepHint(base)).toMatch(/Проверить/);
        expect(importStepHint({ ...base, isChecked: true })).toMatch(/сохранять нечего/);
        expect(importStepHint({ ...base, isChecked: true, hasChanges: true })).toMatch(/Сохранить/);
        expect(importStepHint({ ...base, isChecked: true, applied: true })).toMatch(/Сохранено/);
    });

    it('подпись сущности переехавшего соответствия; незнакомая — как есть', () => {
        expect(entityLabel('supply')).toBe('Поставка');
        expect(entityLabel('contract_kind')).toBe('Вид договора');
        expect(entityLabel('другое')).toBe('другое');
    });
});
