/** Действия карточки «Колонки по умолчанию» (собирает use-report-settings-form). */
export interface ReportSettingsDefaultColumnsActions {
    setShown: (code: string, shown: boolean) => void;
    showAll: () => void;
    /** Сохранить всё и применить колонки и к тем, кто выбирал свои. */
    applyToAll: () => void;
}
