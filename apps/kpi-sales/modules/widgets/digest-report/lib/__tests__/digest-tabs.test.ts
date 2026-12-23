import { describe, expect, it } from 'vitest';
import type { DigestSections } from '@/modules/entities/digest';
import {
    DEFAULT_DIGEST_TAB,
    DIGEST_TABS,
    parseDigestTab,
    withDigestTab,
} from '../digest-tabs';
import {
    DIGEST_TAB_BODY,
    digestTabBodyState,
    isDigestTabLoading,
} from '../digest-tab-sections';

const sections = (
    tasks: DigestSections['tasks'],
    presentations: DigestSections['presentations'],
): DigestSections => ({ tasks, presentations });

describe('подвкладки дайджеста: без «Всё», по умолчанию «По часам»', () => {
    it('вкладки «Всё» нет, первая — «По часам»', () => {
        expect(DIGEST_TABS.map(tab => tab.key)).not.toContain('all');
        expect(DIGEST_TABS[0]?.key).toBe('hours');
        expect(DEFAULT_DIGEST_TAB).toBe('hours');
    });

    it('старая ссылка ?dt=all, мусор и пусто — «По часам»', () => {
        expect(parseDigestTab('all')).toBe('hours');
        expect(parseDigestTab('ерунда')).toBe('hours');
        expect(parseDigestTab('')).toBe('hours');
        expect(parseDigestTab(null)).toBe('hours');
        expect(parseDigestTab(undefined)).toBe('hours');
    });

    it('известная подвкладка из URL — она', () => {
        expect(parseDigestTab('presentations')).toBe('presentations');
        expect(parseDigestTab('employees')).toBe('employees');
    });

    it('«По часам» — без параметра, другие — ?dt=, прочие параметры сохраняются', () => {
        expect(withDigestTab('tab=digest&dt=sales', 'hours')).toBe('?tab=digest');
        expect(withDigestTab('tab=digest', 'sales')).toBe('?tab=digest&dt=sales');
        expect(withDigestTab('dt=all', 'hours')).toBe('');
    });
});

describe('индикаторы подвкладок по sections', () => {
    it('основа готова — «По часам», «План дня», «Лента» без значка', () => {
        const pending = sections('pending', 'pending');
        expect(isDigestTabLoading('hours', pending)).toBe(false);
        expect(isDigestTabLoading('plan', pending)).toBe(false);
        expect(isDigestTabLoading('feed', pending)).toBe(false);
    });

    it('задачи считаются — значок у «Сотрудники» и «Рейтинг» (Ø все)', () => {
        const state = sections('pending', 'ready');
        expect(isDigestTabLoading('employees', state)).toBe(true);
        expect(isDigestTabLoading('rating', state)).toBe(true);
        expect(isDigestTabLoading('presentations', state)).toBe(false);
    });

    it('колонок задач на портале нет — «Сотрудники» задач не ждут, «Рейтинг» ждёт (Ø все)', () => {
        const state = sections('pending', 'ready');
        expect(isDigestTabLoading('employees', state, false)).toBe(false);
        expect(isDigestTabLoading('rating', state, false)).toBe(true);
    });

    it('презентации считаются — значок у «Презентации» и «Продажи»', () => {
        const state = sections('ready', 'pending');
        expect(isDigestTabLoading('presentations', state)).toBe(true);
        expect(isDigestTabLoading('sales', state)).toBe(true);
        expect(isDigestTabLoading('employees', state)).toBe(false);
    });

    it('сбой и off — не «загружается»', () => {
        const state = sections('failed', 'off');
        expect(DIGEST_TABS.some(tab => isDigestTabLoading(tab.key, state))).toBe(false);
    });
});

describe('содержимое открытой подвкладки', () => {
    it('«Презентации» и «Продажи» ждут свой раздел — «загружается…»', () => {
        const state = sections('ready', 'pending');
        expect(digestTabBodyState('presentations', state)).toEqual({
            kind: 'pending',
            text: DIGEST_TAB_BODY.presentations?.pending,
        });
        expect(digestTabBodyState('sales', state).kind).toBe('pending');
    });

    it('сбой — «не загрузилось», без кодов', () => {
        const body = digestTabBodyState('sales', sections('ready', 'failed'));
        expect(body).toEqual({ kind: 'failed', text: DIGEST_TAB_BODY.sales?.failed });
        expect(body.kind === 'failed' && body.text).toMatch(/^Не загрузилось/);
    });

    it('«Сотрудники» показывают основу сразу (задачи — «…» в ячейках)', () => {
        expect(digestTabBodyState('employees', sections('pending', 'pending'))).toEqual({
            kind: 'ready',
        });
    });

    it('раздел готов или выключен — содержимое', () => {
        expect(digestTabBodyState('presentations', sections('ready', 'ready')).kind).toBe('ready');
        expect(digestTabBodyState('presentations', sections('ready', 'off')).kind).toBe('ready');
    });
});
