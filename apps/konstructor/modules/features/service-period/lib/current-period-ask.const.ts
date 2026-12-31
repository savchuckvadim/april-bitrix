/** Что менеджер делает в текущем периоде: документ или сохранение сделки. */
export type CurrentPeriodAction = 'document' | 'save';

export interface CurrentPeriodAsk {
    title: string;
    description: string;
    /** Продолжить в текущем периоде */
    confirmLabel: string;
}

/** Вопрос перед действием с комплектом, с которым клиент уже работает. */
export const CURRENT_PERIOD_ASK: Readonly<Record<CurrentPeriodAction, CurrentPeriodAsk>> = {
    document: {
        title: 'Документ для действующего комплекта?',
        description:
            'Открыт текущий период: с этим комплектом клиент уже работает. Документы на продление делают в следующем периоде. Точно сделать документ для действующего комплекта?',
        confirmLabel: 'Сделать для действующего',
    },
    save: {
        title: 'Изменить действующий комплект?',
        description:
            'Открыт текущий период: с этим комплектом клиент уже работает. Сохранение заменит его в сделке. Новые условия на продление собирают в следующем периоде.',
        confirmLabel: 'Сохранить в действующий',
    },
};
