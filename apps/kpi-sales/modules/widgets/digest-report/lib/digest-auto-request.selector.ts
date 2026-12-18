import type { RootState } from '@/modules/app/model/store';
import {
    buildDigestRequestKey,
    selectDigestUsers,
} from '@/modules/entities/digest';

/**
 * Ключ запроса, который дайджест отправит сам (при входе, смене дня или
 * выборки сотрудников); null — отправлять ещё нечего.
 *
 * Ждём не только структуру отделов, но и применения сохранённого фильтра
 * (report.savedFilterApplied): структура приходит с выбором по умолчанию,
 * сохранённый выбор подставляется следом — запрос по умолчанию тут же
 * устарел бы, а бэк успел бы начать по нему тяжёлый расчёт.
 *
 * Отметку ставит setSavedFilter и при ошибке загрузки фильтра (выбор
 * остаётся по умолчанию). Отложенная цепочка («Разборы звонков») доводит
 * фильтр при переходе в отчёт — а дайджест живёт только там. Пустой domain
 * — публичная страница /share: дайджеста там нет.
 */
export const selectDigestAutoRequestKey = (state: RootState): string | null => {
    const { app, department, digest, report } = state;
    if (!app.domain || department.status !== 'ready' || !digest.date) {
        return null;
    }
    if (!report.savedFilterApplied) return null;

    const users = selectDigestUsers(state);
    return users.length ? buildDigestRequestKey(digest.date, users) : null;
};
