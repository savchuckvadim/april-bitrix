/**
 * Подтверждение перед «Новым вариантом»: сборка сбрасывается, и менеджер должен
 * знать, где она останется. null — спрашивать нечего.
 */

export interface NewVariantConfirmInput {
    /** Название открытого варианта; null — открытого варианта нет */
    openTitle: string | null;
    /** В живой сборке есть правки, которых нет в записи открытого варианта */
    hasUnsavedChanges: boolean;
    /** В живой сборке есть строки */
    hasRows: boolean;
}

/** Вопрос о судьбе сборки, которая сейчас на экране. */
export interface VariantConfirm {
    title: string;
    description: string;
    confirmLabel: string;
}

export const resolveNewVariantConfirm = ({
    openTitle,
    hasUnsavedChanges,
    hasRows,
}: NewVariantConfirmInput): VariantConfirm | null => {
    if (openTitle === null) {
        if (!hasRows) return null;
        return {
            title: 'Начать новый вариант?',
            description:
                'Текущая сборка не сохранена ни в одном варианте и будет потеряна после сохранения нового варианта.',
            confirmLabel: 'Начать новый',
        };
    }
    if (!hasUnsavedChanges) return null;
    return {
        title: 'Начать новый вариант?',
        description: `Текущая сборка будет закрыта. Её правки запишутся в вариант «${openTitle}».`,
        confirmLabel: 'Начать новый',
    };
};
