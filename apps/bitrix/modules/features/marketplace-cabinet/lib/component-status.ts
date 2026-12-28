import type { CabinetComponent } from '@workspace/bitrix';
import {
    COMPONENT_GROUPS,
    COMPONENT_REASON_LABEL,
} from '../consts/component-status.const';

/**
 * Компонент с названием для человека. `null` — внутренний шаг установки,
 * его не показываем; поля нет — прежний бэк, остаётся код.
 */
export type TitledComponent = CabinetComponent & { title?: string | null };

export type ComponentTone = 'done' | 'progress' | 'failed' | 'waiting';

export interface ComponentRow {
    key: string;
    title: string;
    tone: ComponentTone;
    label: string;
}

export interface ComponentGroup {
    type: string;
    title: string;
    rows: ComponentRow[];
}

const statusOf = (
    component: TitledComponent,
): Pick<ComponentRow, 'tone' | 'label'> => {
    const reason = COMPONENT_REASON_LABEL[component.reasonCode ?? ''];
    switch (component.status) {
        case 'installed':
            return { tone: 'done', label: 'установлено' };
        case 'installing':
            return { tone: 'progress', label: 'устанавливается…' };
        case 'error':
            return { tone: 'failed', label: 'ошибка установки' };
        case 'skipped':
            return { tone: 'waiting', label: reason ?? 'пропущено' };
        default:
            return { tone: 'waiting', label: reason ?? 'ожидает' };
    }
};

const rowOf = (component: TitledComponent): ComponentRow | null => {
    const title =
        component.title === undefined
            ? component.componentCode || component.productCode
            : component.title;
    if (!title) return null;
    return {
        key: `${component.productCode}:${component.componentType}:${component.componentCode}`,
        title,
        ...statusOf(component),
    };
};

/** Компоненты по группам; пустых групп и внутренних шагов нет. */
export const componentGroups = (
    components: readonly TitledComponent[],
): ComponentGroup[] =>
    COMPONENT_GROUPS.map(({ type, title }) => ({
        type,
        title,
        rows: components
            .filter(component => component.componentType === type)
            .map(rowOf)
            .filter((row): row is ComponentRow => row !== null),
    })).filter(group => group.rows.length > 0);
