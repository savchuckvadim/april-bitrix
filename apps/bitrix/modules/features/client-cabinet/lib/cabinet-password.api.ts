import { pbxRequest, siteAuthSource, siteSession } from '@workspace/bitrix';

const AUTH_PATH = '/api/cabinet/auth';

interface PasswordSaved {
    ok: boolean;
    /** Сервер открыл вход и поставил cookie; прежний бэк поля не отдаёт. */
    signedIn?: boolean;
}

/**
 * Вход открыт сервером — забрать сессию по cookie. false — войти нужно
 * самому: порталов у учётки нет или браузер не сохранил cookie.
 */
const enter = async (saved: PasswordSaved): Promise<boolean> =>
    saved.signedIn === true && (await siteSession.refresh());

/** Пароль по ссылке из письма. @returns вошли ли сразу */
export const setPasswordByLink = async (
    token: string,
    password: string,
): Promise<{ signedIn: boolean }> => {
    const saved = await pbxRequest<PasswordSaved>({
        method: 'POST',
        path: `${AUTH_PATH}/set-password`,
        body: { token, password },
        anonymous: true,
        credentials: 'include',
    });
    return { signedIn: await enter(saved) };
};

/** Сменить пароль, зная текущий. @returns остались ли вошедшими */
export const changePassword = async (
    currentPassword: string,
    newPassword: string,
): Promise<{ signedIn: boolean }> => {
    const saved = await pbxRequest<PasswordSaved>({
        method: 'POST',
        path: `${AUTH_PATH}/change-password`,
        body: { currentPassword, newPassword },
        authSource: siteAuthSource,
        credentials: 'include',
    });
    return { signedIn: await enter(saved) };
};
