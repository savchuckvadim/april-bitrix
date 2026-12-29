/** Каких дат договора не хватило, чтобы отправить отчёт. */
export const getContractWarning = (
    noStart: boolean,
    noEnd: boolean,
): string => {
    if (noStart && noEnd) return 'Заполните даты действия договора';
    return noStart
        ? 'Заполните дату начала договора («с»)'
        : 'Заполните дату окончания договора («по»)';
};
