/** Тексты карточек страницы звонка: по-русски, без кодов. */
export const CALL_PAGE_CARDS_TEXT = {
    summary: {
        /** Заголовок, когда оценки видны. */
        titleWithScore: 'Суть и оценка',
        /** Заголовок, когда оценки скрыты видом разбора портала. */
        title: 'Суть разговора',
        why: 'Почему такая оценка',
        todo: 'Что сделать по этому звонку',
        coaching: 'Что потренировать менеджеру',
        weighted: (score: number) => `Взвешенная оценка — ${score} из 100`,
        script: (percent: number) => `Соответствие скрипту — ${percent} %`,
    },
    sectionScore: (score: string) => `${score} из 10`,
    methodologyDone: (done: number, total: number) =>
        `Выполнено пунктов: ${done} из ${total}`,
    /** Статус пункта методики, если сервер не прислал его словами. */
    checkpointStatus: {
        done: 'Выполнен',
        missed: 'Пропущен',
        not_applicable: 'Не относится к звонку',
    },
} as const;
