import { Bitrix } from '@workspace/bitrix';
import { createPortalSessionOpener } from './portal-session';

let opener: (() => Promise<void>) | null = null;

/**
 * Сессия портала на сервере event-sales — для ручек, которые без неё не
 * пускают («Изменить признаки» и т. п.). Тот же обмен, что у работы через
 * сервер: токен общий, открывается лениво и один раз на вкладку.
 */
export const ensurePortalSession = (): Promise<void> => {
    opener ??= createPortalSessionOpener(Bitrix.getService().api);
    return opener();
};
