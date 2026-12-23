import { describe, expect, it } from 'vitest';
import type { BXUser } from '@workspace/bx';
import { REPORT_SNAPSHOT_MAX_AGE_MS } from '../../consts/report-snapshot.consts';
import type { ReportSnapshotState } from '../../model/report-snapshot.types';
import {
    buildSnapshotStorageKey,
    isSameIdentity,
    resolveSnapshotIdentity,
    type SnapshotAppContext,
} from '../snapshot-identity.util';
import {
    formatSnapshotTime,
    resolveScopeSnapshotNote,
    resolveSnapshotNote,
    snapshotKindsFor,
} from '../snapshot-note.util';
import {
    isSnapshotFresh,
    isSnapshotRecord,
    isSnapshotValue,
} from '../snapshot-record.util';

const user = (id: number) => ({ ID: id }) as unknown as BXUser;

const app = (overrides: Partial<SnapshotAppContext> = {}): SnapshotAppContext => ({
    domain: 'p.bitrix24.ru',
    isPublic: false,
    layoutKind: 'report',
    bitrix: { user: user(5), isSuperUser: false },
    viewAs: { user: null },
    ...overrides,
});

describe('resolveSnapshotIdentity — чей снимок', () => {
    it('портал и реальный пользователь фрейма', () => {
        expect(resolveSnapshotIdentity(app())).toEqual({
            domain: 'p.bitrix24.ru',
            userId: 5,
        });
    });

    it('«Смотреть как…» — снимком не пользуемся', () => {
        expect(resolveSnapshotIdentity(app({ viewAs: { user: user(7) } }))).toBeNull();
    });

    it('публичная ссылка /share — снимком не пользуемся', () => {
        expect(resolveSnapshotIdentity(app({ isPublic: true }))).toBeNull();
        expect(resolveSnapshotIdentity(app({ layoutKind: 'public' }))).toBeNull();
    });

    it('пользователь или портал неизвестны — снимка нет', () => {
        expect(
            resolveSnapshotIdentity(app({ bitrix: { user: null, isSuperUser: false } })),
        ).toBeNull();
        expect(resolveSnapshotIdentity(app({ domain: '' }))).toBeNull();
    });

    it('сравнение: тот же портал и пользователь', () => {
        const a = { domain: 'p.bitrix24.ru', userId: 5 };
        expect(isSameIdentity(a, { ...a })).toBe(true);
        expect(isSameIdentity(a, { ...a, userId: 6 })).toBe(false);
        expect(isSameIdentity(a, { ...a, domain: 'q.bitrix24.ru' })).toBe(false);
        expect(isSameIdentity(a, null)).toBe(false);
    });
});

describe('buildSnapshotStorageKey — ключ включает портал, пользователя и вид', () => {
    it('другой пользователь, портал или вид — другая запись', () => {
        const base = buildSnapshotStorageKey('report', {
            domain: 'p.bitrix24.ru',
            userId: 5,
        });
        const otherUser = buildSnapshotStorageKey('report', {
            domain: 'p.bitrix24.ru',
            userId: 6,
        });
        const otherPortal = buildSnapshotStorageKey('report', {
            domain: 'q.bitrix24.ru',
            userId: 5,
        });
        const otherKind = buildSnapshotStorageKey('digest', {
            domain: 'p.bitrix24.ru',
            userId: 5,
        });

        expect(base.domain).toBe('p.bitrix24.ru');
        expect(base.name).toContain('5');
        expect(otherUser).not.toEqual(base);
        expect(otherPortal).not.toEqual(base);
        expect(otherKind).not.toEqual(base);
    });
});

describe('isSnapshotRecord / isSnapshotFresh — что годится к показу', () => {
    it('строки отчёта — непустой массив, дайджест — объект', () => {
        expect(isSnapshotValue('report', [{ id: 1 }])).toBe(true);
        expect(isSnapshotValue('report', [])).toBe(false);
        expect(isSnapshotValue('calling', { rows: [] })).toBe(false);
        expect(isSnapshotValue('digest', { summary: {} })).toBe(true);
        expect(isSnapshotValue('digest', [])).toBe(false);
    });

    it('запись чужой формы не читается', () => {
        expect(isSnapshotRecord('report', { requestKey: 'k', value: [1] })).toBe(true);
        expect(isSnapshotRecord('report', { value: [1] })).toBe(false);
        expect(isSnapshotRecord('report', { requestKey: '', value: [1] })).toBe(false);
        expect(isSnapshotRecord('report', null)).toBe(false);
        expect(isSnapshotRecord('report', 'строка')).toBe(false);
    });

    it('старше 7 суток — не показывается', () => {
        const now = Date.UTC(2026, 11, 23, 9, 0);
        expect(isSnapshotFresh(now - REPORT_SNAPSHOT_MAX_AGE_MS, now)).toBe(true);
        expect(isSnapshotFresh(now - REPORT_SNAPSHOT_MAX_AGE_MS - 1, now)).toBe(false);
        expect(isSnapshotFresh(Number.NaN, now)).toBe(false);
    });
});

describe('подпись снимка', () => {
    const savedAt = new Date(2026, 11, 21, 18, 40).getTime();
    const later = new Date(2026, 11, 22, 9, 5).getTime();
    const none: ReportSnapshotState = { report: null, calling: null, digest: null };

    it('время — «21.12 18:40»', () => {
        expect(formatSnapshotTime(savedAt)).toBe('21.12 18:40');
    });

    it('шапка отчёта — события и звонки по нуждам вкладки, дайджест — свой', () => {
        expect(snapshotKindsFor('report', { events: true, callings: true })).toEqual([
            'report',
            'calling',
        ]);
        expect(snapshotKindsFor('report', { events: false, callings: false })).toEqual(
            [],
        );
        expect(snapshotKindsFor('digest', { events: true, callings: true })).toEqual([
            'digest',
        ]);
    });

    it('снимка нет — подписи нет', () => {
        expect(resolveSnapshotNote(['report', 'calling'], none)).toBeNull();
    });

    it('идёт свежий расчёт — «Цифры на … — обновляем…» по самому старому снимку', () => {
        const note = resolveSnapshotNote(['report', 'calling'], {
            ...none,
            report: { requestKey: 'k', savedAt: later, phase: 'refreshing' },
            calling: { requestKey: 'k', savedAt, phase: 'refreshing' },
        });
        expect(note).toEqual({
            tone: 'muted',
            text: 'Цифры на 21.12 18:40 — обновляем…',
        });
    });

    it('свежий расчёт не удался — предупреждение, а не «обновляем…»', () => {
        const note = resolveSnapshotNote(['report'], {
            ...none,
            report: { requestKey: 'k', savedAt, phase: 'failed' },
        });
        expect(note).toEqual({
            tone: 'warning',
            text: 'Не удалось обновить, показаны цифры на 21.12 18:40',
        });
    });

    it('в окне стрелок периода подписи прежнего снимка в шапке нет, у дайджеста — есть', () => {
        const shown: ReportSnapshotState = {
            report: { requestKey: 'k', savedAt, phase: 'refreshing' },
            calling: null,
            digest: { requestKey: 'd', savedAt, phase: 'refreshing' },
        };
        const needs = { events: true, callings: true };

        expect(
            resolveScopeSnapshotNote({
                scope: 'report',
                needs,
                shown,
                isPeriodRequestScheduled: true,
            }),
        ).toBeNull();
        expect(
            resolveScopeSnapshotNote({
                scope: 'report',
                needs,
                shown,
                isPeriodRequestScheduled: false,
            })?.text,
        ).toBe('Цифры на 21.12 18:40 — обновляем…');
        expect(
            resolveScopeSnapshotNote({
                scope: 'digest',
                needs,
                shown,
                isPeriodRequestScheduled: true,
            }),
        ).not.toBeNull();
    });

    it('снимок вида, которого вкладка не показывает, подписи не даёт', () => {
        const note = resolveSnapshotNote(['digest'], {
            ...none,
            report: { requestKey: 'k', savedAt, phase: 'refreshing' },
        });
        expect(note).toBeNull();
    });
});
