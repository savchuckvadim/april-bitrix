import { customAxios } from '@workspace/nest-admin-api';
import type {
    AppWidget,
    AppWidgetCode,
    UpdateWidgetPayload,
    WidgetCatalog,
} from '../../model';

const WIDGETS_URL = '/api/admin/widgets';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

/**
 * Виджеты приложения April (бэк: `admin/widgets`) — пути руками поверх
 * общего `customAxios`, как в разделе «Подключение».
 */
export class AppWidgetsHelper {
    /** Все виджеты с действующими значениями и справочник мест. */
    catalog(): Promise<WidgetCatalog> {
        return customAxios<WidgetCatalog>({ url: WIDGETS_URL, method: 'GET' });
    }

    /** Сохранить присланные поля; ошибка в одном — не сохранено ничего. */
    update(
        code: AppWidgetCode,
        payload: UpdateWidgetPayload,
    ): Promise<AppWidget> {
        return customAxios<AppWidget>({
            url: `${WIDGETS_URL}/${code}`,
            method: 'PUT',
            headers: JSON_HEADERS,
            data: payload,
        });
    }
}
