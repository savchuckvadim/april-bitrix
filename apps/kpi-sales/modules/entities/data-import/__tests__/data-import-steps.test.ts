import { describe, expect, it } from 'vitest';
import { DATA_IMPORT_STATUSES } from '../lib/data-import-status';
import {
    DATA_IMPORT_STEPS,
    defaultImportStep,
    importStepState,
    type DataImportStep,
    type DataImportStepState,
} from '../lib/data-import-steps';
import type { DataImportStatus } from '../model/types';

/** Состояние → [шаг по умолчанию, дубли, запись]. */
const TABLE: Readonly<Record<DataImportStatus, [DataImportStep, DataImportStepState, DataImportStepState]>> = {
    uploaded: ['file', 'todo', 'locked'],
    duplicates_queued: ['duplicates', 'running', 'locked'],
    duplicates_running: ['duplicates', 'running', 'locked'],
    duplicates_done: ['duplicates', 'done', 'todo'],
    duplicates_failed: ['duplicates', 'problem', 'locked'],
    cancelled: ['duplicates', 'problem', 'locked'],
    write_queued: ['write', 'done', 'running'],
    write_running: ['write', 'done', 'running'],
    write_done: ['write', 'done', 'done'],
    write_failed: ['write', 'done', 'problem'],
    write_cancelled: ['write', 'done', 'problem'],
    rollback_queued: ['write', 'done', 'running'],
    rollback_running: ['write', 'done', 'running'],
    rollback_done: ['write', 'done', 'todo'],
    rollback_failed: ['write', 'done', 'problem'],
};

describe('шаги загрузки', () => {
    it('три шага по порядку', () => {
        expect(DATA_IMPORT_STEPS).toEqual(['file', 'duplicates', 'write']);
    });

    it.each(DATA_IMPORT_STATUSES)('%s', status => {
        const [step, duplicates, write] = TABLE[status];
        expect(defaultImportStep(status)).toBe(step);
        expect(importStepState('file', status)).toBe('done');
        expect(importStepState('duplicates', status)).toBe(duplicates);
        expect(importStepState('write', status)).toBe(write);
    });
});
