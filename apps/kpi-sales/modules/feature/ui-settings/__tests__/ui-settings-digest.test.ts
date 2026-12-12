import { describe, expect, it } from 'vitest';
import { sanitizeDigestHiddenColumns } from '../lib/ui-settings-digest';
import type { UiSettingsBlob } from '../lib/ui-settings.types';
import { uiSettingsActions, uiSettingsReducer } from '../model/ui-settings-slice';

const initial = () => uiSettingsReducer(undefined, { type: 'init' });

describe('sanitizeDigestHiddenColumns — скрытые колонки дайджеста из блоба', () => {
    it('не список — ничего не скрыто', () => {
        expect(sanitizeDigestHiddenColumns(undefined)).toEqual([]);
        expect(sanitizeDigestHiddenColumns(null)).toEqual([]);
        expect(sanitizeDigestHiddenColumns('done')).toEqual([]);
        expect(sanitizeDigestHiddenColumns({ 0: 'done' })).toEqual([]);
    });

    it('протухшие и чужие коды отбрасываются, повторы убраны, порядок — как в таблице', () => {
        expect(
            sanitizeDigestHiddenColumns(['sales', 'expired', 5, null, 'tasksEver', 'sales', 'worked']),
        ).toEqual(['tasksEver', 'sales']);
    });
});

describe('ui-settings slice — колонки дайджеста', () => {
    it('по умолчанию ничего не скрыто (новые колонки видны)', () => {
        expect(initial().digestHiddenColumns).toEqual([]);
    });

    it('гидратация чистит протухшее значение', () => {
        const state = uiSettingsReducer(
            initial(),
            uiSettingsActions.hydrateDigestSettings({ hiddenColumns: ['done', 'нет такой'] }),
        );
        expect(state.digestHiddenColumns).toEqual(['done']);
        const broken = uiSettingsReducer(
            state,
            uiSettingsActions.hydrateDigestSettings({ hiddenColumns: 'done' }),
        );
        expect(broken.digestHiddenColumns).toEqual([]);
    });

    it('выбор пользователя сохраняется в стейт', () => {
        const state = uiSettingsReducer(
            initial(),
            uiSettingsActions.setDigestHiddenColumns(['tasksClosed', 'plannedAtStart']),
        );
        expect(state.digestHiddenColumns).toEqual(['plannedAtStart', 'tasksClosed']);
    });

    it('форма ключа в блобе', () => {
        const blob: UiSettingsBlob = {
            version: 1,
            updatedAt: '2026-12-12T10:00:00.000Z',
            digest: { hiddenColumns: ['sales'] },
        };
        expect(blob.digest?.hiddenColumns).toEqual(['sales']);
    });
});
