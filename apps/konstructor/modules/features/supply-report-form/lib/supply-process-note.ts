export interface SupplyProcessNoteInput {
    needProcess: boolean;
    /** Передача в отдел сервиса без заявки RPA */
    isLightHandover: boolean;
    /** Открытая заявка RPA этой сделки */
    rpaId: number | null;
}

/** Подпись под галкой «Запустить процесс поставки»: что произойдёт после отчёта; нечего сказать — null. */
export const supplyProcessNote = ({ needProcess, isLightHandover, rpaId }: SupplyProcessNoteInput): string | null => {
    if (!needProcess) return null;
    if (isLightHandover) return 'После отчёта откроется окно передачи в отдел сервиса';
    // заявка уже есть: init-supply её обновит, второй не заведёт
    return rpaId ? `Заявка № ${rpaId} будет обновлена` : null;
};
