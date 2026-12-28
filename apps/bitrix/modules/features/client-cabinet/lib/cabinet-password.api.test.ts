import { beforeEach, describe, expect, it, vi } from 'vitest';
import { changePassword, setPasswordByLink } from './cabinet-password.api';

const { pbxRequest, refresh } = vi.hoisted(() => ({
    pbxRequest: vi.fn(),
    refresh: vi.fn(),
}));
vi.mock('@workspace/bitrix', () => ({
    pbxRequest,
    siteAuthSource: 'site',
    siteSession: { refresh },
}));

describe('пароль кабинета', () => {
    beforeEach(() => {
        pbxRequest.mockReset().mockResolvedValue({ ok: true, signedIn: true });
        refresh.mockReset().mockResolvedValue(true);
    });

    it('по ссылке: сервер открыл вход — забираем сессию по cookie', async () => {
        await expect(setPasswordByLink('t', 'Пароль2026')).resolves.toEqual({
            signedIn: true,
        });
        expect(pbxRequest).toHaveBeenCalledWith({
            method: 'POST',
            path: '/api/cabinet/auth/set-password',
            body: { token: 't', password: 'Пароль2026' },
            anonymous: true,
            credentials: 'include',
        });
    });

    it.each([
        ['прежний бэк поля не отдаёт', { ok: true }],
        ['порталов у учётки нет', { ok: true, signedIn: false }],
    ])('%s — войти нужно самому, cookie не спрашиваем', async (_name, saved) => {
        pbxRequest.mockResolvedValue(saved);
        await expect(setPasswordByLink('t', 'Пароль2026')).resolves.toEqual({
            signedIn: false,
        });
        expect(refresh).not.toHaveBeenCalled();
    });

    it('браузер не сохранил cookie — войти нужно самому', async () => {
        refresh.mockResolvedValue(false);
        await expect(setPasswordByLink('t', 'Пароль2026')).resolves.toEqual({
            signedIn: false,
        });
    });

    it('смена пароля — от имени вошедшего', async () => {
        await expect(changePassword('Старый2026', 'Новый2027')).resolves.toEqual({
            signedIn: true,
        });
        expect(pbxRequest).toHaveBeenCalledWith({
            method: 'POST',
            path: '/api/cabinet/auth/change-password',
            body: { currentPassword: 'Старый2026', newPassword: 'Новый2027' },
            authSource: 'site',
            credentials: 'include',
        });
    });

    it('отказ сервера уходит наверх, сессию не трогаем', async () => {
        pbxRequest.mockRejectedValue(new Error('Текущий пароль неверный'));
        await expect(changePassword('мимо', 'Новый2027')).rejects.toThrow(
            'Текущий пароль неверный',
        );
        expect(refresh).not.toHaveBeenCalled();
    });
});
