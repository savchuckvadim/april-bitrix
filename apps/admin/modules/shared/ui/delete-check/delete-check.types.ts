/** Договор `GET|DELETE admin/{portals|clients}/:id[/deletion]`. */
export interface DeletionItem {
    title: string;
    count: number;
    /** Больше, чем посчитано. */
    more: boolean;
    hint: string | null;
}

export interface DeletionCheck {
    id: number;
    /** Домен или название: его вводят для подтверждения. */
    title: string;
    canDelete: boolean;
    blockers: DeletionItem[];
    removable: DeletionItem[];
}

export interface DeletionResult {
    id: number;
    title: string;
    removed: DeletionItem[];
}

export interface DeleteTexts {
    action: string;
    description: string;
    dialogTitle: (title: string) => string;
    removableTitle: string;
    confirmLabel: (title: string) => string;
    done: (title: string) => string;
}

/** Что удаляем: ручки, тексты, куда уйти и какой кэш сбросить. */
export interface DeleteTarget {
    checkKey: readonly unknown[];
    load: () => Promise<DeletionCheck>;
    remove: (confirmation: string) => Promise<DeletionResult>;
    texts: DeleteTexts;
    listPath: string;
    /** Списки, которые надо перечитать. */
    staleKeys: ReadonlyArray<readonly unknown[]>;
    /** Данные самой удалённой записи: убрать, не перечитывая. */
    removedKeys: ReadonlyArray<readonly unknown[]>;
}
