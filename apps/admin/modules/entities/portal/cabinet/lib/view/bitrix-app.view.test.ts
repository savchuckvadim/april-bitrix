import { describe, expect, it } from 'vitest';
import {
    BITRIX_APP_FIELD,
    BITRIX_APP_TEXT,
} from '../../consts/bitrix-app.const';
import {
    bitrixAppFields,
    installMarks,
    keysSavedText,
    shortDateTime,
} from './bitrix-app.view';

const SETUP = {
    handlerUrl: 'https://api.example.test/app',
    installUrl: 'https://api.example.test/install',
    scopes: ['crm', 'user', 'placement'],
    devSectionUrl: 'https://client.example.test/devops/section/standard/',
};

const INSTALLED = {
    installed: true,
    status: 'L',
    installedAt: '2026-12-28T10:05:00.000Z',
    tokenExpiresAt: null,
};

const keys = (updatedAt: string | null) => ({
    set: true,
    clientId: 'local.example',
    updatedAt,
});

describe('bitrixAppFields', () => {
    const fields = bitrixAppFields(SETUP);

    it('поля идут в том же порядке, что на экране Битрикс24', () => {
        expect(fields.map(item => item.label)).toEqual([
            BITRIX_APP_FIELD.type.label,
            BITRIX_APP_FIELD.installUrl,
            BITRIX_APP_FIELD.selfFinish.label,
            BITRIX_APP_FIELD.handlerUrl,
            BITRIX_APP_FIELD.mobile.label,
            BITRIX_APP_FIELD.menu.label,
            BITRIX_APP_FIELD.scopes.label,
        ]);
    });

    it('копируется только то, что вставляют в форму', () => {
        expect(
            fields.filter(item => item.copy).map(item => item.value),
        ).toEqual([
            SETUP.installUrl,
            SETUP.handlerUrl,
            BITRIX_APP_FIELD.menu.value,
        ]);
    });

    it('права — списком: с названиями, а без них — кодами', () => {
        expect(fields.at(-1)?.items).toEqual(SETUP.scopes);
        expect(
            bitrixAppFields({ ...SETUP, scopeLabels: ['CRM (crm)'] }).at(-1)
                ?.items,
        ).toEqual(['CRM (crm)']);
    });
});

describe('даты блока приложения', () => {
    it('пустая и неразобранная дата — не «Invalid Date»', () => {
        expect(shortDateTime(null)).toBeNull();
        expect(shortDateTime('когда-то')).toBeNull();
        expect(shortDateTime('2026-12-28T10:05:00.000Z')).toMatch(
            /28\.12\.2026/,
        );
    });

    it('ключи сохранены: с датой и без неё', () => {
        expect(keysSavedText(keys('2026-12-28T10:05:00.000Z'))).toContain(
            '28.12.2026',
        );
        expect(keysSavedText(keys(null))).toBe(BITRIX_APP_TEXT.keysSavedNoDate);
    });
});

describe('installMarks', () => {
    it('не установлено — одна спокойная отметка', () => {
        expect(
            installMarks({
                install: {
                    installed: false,
                    status: null,
                    installedAt: null,
                    tokenExpiresAt: null,
                },
                lastRefresh: null,
            }),
        ).toEqual([{ text: BITRIX_APP_TEXT.notInstalled, tone: 'muted' }]);
    });

    it('установлено, доступ ещё не обновлялся — только дата установки', () => {
        const marks = installMarks({ install: INSTALLED, lastRefresh: null });
        expect(marks).toHaveLength(1);
        expect(marks[0]?.tone).toBe('success');
        expect(marks[0]?.text).toContain('28.12.2026');
    });

    it('доступ не обновился — предупреждение рядом с установкой', () => {
        const marks = installMarks({
            install: INSTALLED,
            lastRefresh: {
                ok: false,
                at: '2026-12-28T12:00:00.000Z',
                error: 'invalid_client',
            },
        });
        expect(marks.map(mark => mark.tone)).toEqual(['success', 'warning']);
    });

    it('даты нет — отметка без хвоста', () => {
        const marks = installMarks({
            install: { ...INSTALLED, installedAt: null },
            lastRefresh: { ok: true, at: null, error: null },
        });
        expect(marks.map(mark => mark.text)).toEqual([
            BITRIX_APP_TEXT.installedNoDate,
            BITRIX_APP_TEXT.refreshed('').trim(),
        ]);
    });
});
