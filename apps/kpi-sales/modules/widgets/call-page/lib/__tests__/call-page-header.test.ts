import { describe, expect, it } from 'vitest';
import type { CallPageCallDto } from '@/modules/entities/call-page';
import { callPageHeaderView } from '../call-page-header';
import { callPage } from './call-page-view.fixtures';

/*
 * Шапка: по ней звонок находится — номер разбора и клиент, когда бэк их
 * пришлёт; нет полей — их нет и в шапке.
 */

const call = (patch: Partial<CallPageCallDto> = {}): CallPageCallDto => ({
    ...callPage().call,
    ...patch,
});

describe('callPageHeaderView — шапка страницы звонка', () => {
    it('с номером и без клиента — «Разбор № 4806», клиента нет', () => {
        const view = callPageHeaderView(call({ transcriptionId: '4806' }));
        expect(view.number).toBe('Разбор № 4806');
        expect(view.client).toBeNull();
        expect(view.title).toBe('Иван Петров');
    });

    it('номер числом — тоже «Разбор № …»', () => {
        expect(callPageHeaderView(call({ transcriptionId: 5390 })).number).toBe('Разбор № 5390');
    });

    it('с клиентом', () => {
        expect(callPageHeaderView(call({ client: 'ООО «Ромашка»' })).client).toBe('ООО «Ромашка»');
    });

    it('бэк полей не прислал (сейчас так) — ни номера, ни клиента', () => {
        const view = callPageHeaderView(call());
        expect(view.number).toBeNull();
        expect(view.client).toBeNull();
    });

    it('пустые значения — как нет поля', () => {
        const view = callPageHeaderView(
            call({ transcriptionId: ' ', client: '', managerName: ' ' }),
        );
        expect(view).toMatchObject({ number: null, client: null, title: 'Разбор звонка' });
        expect(callPageHeaderView(call({ transcriptionId: Number.NaN })).number).toBeNull();
    });

    it('дата и длительность — только то, что есть', () => {
        expect(callPageHeaderView(call()).details).toHaveLength(2);
        expect(callPageHeaderView(call({ startedAt: null, durationSec: null })).details).toEqual(
            [],
        );
    });
});
