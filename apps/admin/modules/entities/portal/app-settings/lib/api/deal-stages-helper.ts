import { customAxios } from '@workspace/nest-admin-api';

/** Живая стадия воронки сделок портала — строка списка выбора. */
export interface PortalDealStage {
    /**
     * Идентификатор стадии В ТОМ ЖЕ виде, в каком его принимает запись в
     * сделку («C97:UC_YJOC8K»): в настройку он кладётся как есть, без
     * преобразований.
     */
    id: string;
    name: string;
    /**
     * Код стадии в каноне portal-lib. null — стадии в каноне нет: её завёл
     * владелец портала руками, и адресовать её можно только настройкой.
     * Ради таких стадий ручка и сделана.
     */
    code: string | null;
    /** «S» — успешная, «F» — провальная, null — сделка в работе. */
    semantics: string | null;
}

/** Ответ ручки живых стадий воронки. */
export interface PortalDealStagesResponse {
    domain: string;
    categoryBitrixId: string;
    categoryName: string;
    stages: PortalDealStage[];
}

/**
 * Живые стадии воронки сделок портала
 * (`GET admin/portal/:portalId/deal-stages`).
 *
 * Вызов написан руками, а не сгенерирован orval: маршрут появился после
 * последнего прогона генератора. Транспорт тот же — мутатор пакета
 * (`customAxios`: базовый адрес, авторизация, разбор конверта бэка),
 * поэтому переезд на сгенерированный клиент будет заменой одной строки.
 *
 * Ручка ходит в Битрикс портала по домену, поэтому НЕ fail-open, в отличие
 * от источника полей анкет: недоступный портал — это ошибка запроса, и
 * виджет показывает «не удалось загрузить» с кнопкой повтора.
 */
export class DealStagesHelper {
    list(portalId: number): Promise<PortalDealStagesResponse> {
        return customAxios<PortalDealStagesResponse>({
            url: `/api/admin/portal/${portalId}/deal-stages`,
            method: 'GET',
        });
    }
}
