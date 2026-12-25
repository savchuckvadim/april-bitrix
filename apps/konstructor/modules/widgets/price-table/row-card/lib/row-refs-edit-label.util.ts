/** Подпись значка правки товара: перечисляет только то, что в ней можно поменять. Договор общий для набора, его здесь нет. */
export const rowRefsEditLabel = (locks: { complectLocked: boolean }): string => {
    const editable = [...(locks.complectLocked ? [] : ['комплект']), 'количество доступов (ОД)'];
    return `Изменить ${editable.join(', ')}`;
};
