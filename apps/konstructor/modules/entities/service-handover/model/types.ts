import type { InitSupplyRequest } from '../../supply-report-document';

/**
 * Облегчённая передача в отдел сервиса: формы ручек
 * `supply/direct-service-deal*`, описанные руками. После `pnpm run generate` в
 * nest-konstructor-api их заменят сгенерированные DirectServiceDeal*Dto:
 * правятся только этот файл и helper.
 */

/** Создать новую сервисную сделку или обновить уже созданную */
export type HandoverMode = 'create' | 'update';

export interface HandoverPrepareRequest {
    domain: string;
    /** Сделка отдела продаж, которую передают */
    sourceDealId: number;
}

/** Открытая сервисная сделка, найденная по этой продаже */
export interface ExistingServiceDeal {
    id: number;
    title: string | null;
    stageId: string | null;
    createdAt: string | null;
    /** `link` — по полю-связи (точно она), `company` — по компании (возможно, другая поставка) */
    matchedBy: 'link' | 'company';
}

/** Данные окна передачи */
export interface HandoverPrepared {
    companyId: number | null;
    companyTitle: string | null;
    /** Рег. лист, который уже записан в компании */
    currentRegistrationList: string | null;
    /** Id комплектов в АРМ из поля сделки */
    complectArmIds: string[];
    existingServiceDeal: ExistingServiceDeal | null;
    /** Битрикс не ответил на поиск сервисной сделки: есть ли она, неизвестно */
    isServiceDealCheckFailed: boolean;
}

/** Тело передачи: всё, что ушло бы в заявку RPA, и поля окна */
export interface HandoverRequest extends InitSupplyRequest {
    managerOsId: number;
    /** Ключ открытого окна: повтор с ним второй сделки не создаёт */
    operationId: string;
    mode: HandoverMode;
    /** Обновляемая сервисная сделка; только при mode = update */
    targetDealId?: number;
    /** Сервисная сделка, которую окно показало; нашлась другая — бэк откажет, вторую не создаст */
    knownServiceDealId: number | null;
}

export interface HandoverResult {
    dealId: number;
    action: 'created' | 'updated';
    variantsCopied: number;
    /** Что не удалось после записи сделки, текстом для менеджера */
    warnings: string[];
}

/** Ответы менеджера в окне передачи */
export interface HandoverInput {
    /** Файл готового отчёта о поставке */
    reportFile: string;
    operationId: string;
    /** Пусто — в компании остаётся прежний рег. лист */
    registrationList: string;
    armIds: string[];
    managerId: number;
    mode: HandoverMode;
    /** Сервисная сделка из окна: её обновляют, а при создании новой она остаётся */
    knownServiceDealId: number | null;
}
