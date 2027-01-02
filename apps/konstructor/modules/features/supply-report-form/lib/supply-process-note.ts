import type { SupplyRpaSearchStatus } from '@/modules/entities/supply-report-document';

export interface SupplyProcessNoteInput {
    needProcess: boolean;
    /** Передача в отдел сервиса без заявки RPA */
    isLightHandover: boolean;
    /** Открытая заявка RPA этой сделки */
    rpaId: number | null;
    /** Чем закончился её поиск */
    rpaSearch: SupplyRpaSearchStatus;
}

/** Номера открытой заявки нет: что менеджеру об этом знать */
const WITHOUT_REQUEST: Record<SupplyRpaSearchStatus, string | null> = {
    pending: null,
    done: 'Открытая заявка не найдена: будет создана новая',
    failed: 'Битрикс не ответил, есть ли открытая заявка: сервер проверит это при отправке',
};

/** Подпись под галкой «Запустить процесс поставки»: что произойдёт после отчёта; нечего сказать — null. */
export const supplyProcessNote = ({
    needProcess,
    isLightHandover,
    rpaId,
    rpaSearch,
}: SupplyProcessNoteInput): string | null => {
    if (!needProcess) return null;
    if (isLightHandover) return 'После отчёта откроется окно передачи в отдел сервиса';
    // заявка уже есть: init-supply её обновит, второй не заведёт
    return rpaId ? `Заявка № ${rpaId} будет обновлена` : WITHOUT_REQUEST[rpaSearch];
};
