/** Подпись значка правки товара: перечисляет только то, что в ней можно поменять. */
export const rowRefsEditLabel = (locks: { complectLocked: boolean; contractLocked: boolean }): string => {
    const editable = [
        ...(locks.complectLocked ? [] : ['комплект']),
        'количество доступов (ОД)',
        ...(locks.contractLocked ? [] : ['договор']),
    ];
    return `Изменить ${editable.join(', ')}`;
};
