/**
 * «Возможности» портала (бэк: `GET admin/cabinet/portals/:portalId/features`).
 * Формы описаны руками по договору этапа 5: ручки ещё нет в клиенте orval.
 *
 * Коды частей и возможностей, статусы и виды требований — строки: новый
 * сервер может знать больше, незнакомое показывается как пришло.
 */

/** Готова / частично / не включена / нет данных. */
export type FeatureStatus = 'ready' | 'partial' | 'off' | 'unknown';

/** Стоит / нужно сделать / сервер не проверяет. */
export type RequirementStatus = 'ok' | 'todo' | 'unknown';

/** Часть приложения: отдел продаж (`sales`) или отдел сервиса (`service`). */
export interface PortalFeaturePart {
    code: string;
    title: string;
    /** Часть включена порталу. */
    enabled: boolean;
}

/** Что нужно возможности: виджет, настройка или поля и списки части. */
export interface FeatureRequirement {
    /** `widget`, `settings` или `entities`. */
    kind: string;
    title: string;
    /** Обычно {@link RequirementStatus}. */
    status: string;
    /** Пояснение по-русски: «выключено», «поставлено вручную». */
    detail: string | null;
    /** Где это ставится; путь админки уже с номером портала. */
    link: { title: string; href: string } | null;
}

/** Рассылка возможности и сколько людей её получает. */
export interface FeatureRecipients {
    code: string;
    title: string;
    count: number;
}

export interface PortalFeature {
    code: string;
    /** Код части из {@link PortalFeatures.parts}. */
    part: string;
    title: string;
    description: string;
    /** `draft` — что нужно возможности, перечислено ещё не полностью. */
    composition: 'known' | 'draft';
    /** Обычно {@link FeatureStatus}. */
    status: string;
    /** В порядке показа: виджеты, настройки, сущности. */
    requirements: FeatureRequirement[];
    recipients: FeatureRecipients[];
    /** Установка одной кнопкой — пока заглушка; note — почему нельзя нажать. */
    install: { available: false; note: string };
}

export interface PortalFeatures {
    parts: PortalFeaturePart[];
    features: PortalFeature[];
}
