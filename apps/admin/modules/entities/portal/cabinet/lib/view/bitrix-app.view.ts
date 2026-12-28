import type { Tone } from '@workspace/april-ui/tones';
import {
    BITRIX_APP_FIELD as FIELD,
    BITRIX_APP_TEXT as TEXT,
} from '../../consts/bitrix-app.const';
import type { CabinetBitrixAppConnection } from '../../model';

/** Поле формы «Локальное приложение» в Битрикс24. */
export interface BitrixAppField {
    label: string;
    value: string;
    /** Значение вставляют в форму — показать «скопировать». */
    copy: boolean;
    /** Что отметить в списке: списком значение в форму не вставить. */
    items?: readonly string[];
}

const field = (label: string, value: string, copy = false): BitrixAppField => ({
    label,
    value,
    copy,
});

/** Поля в том же порядке, что на экране Битрикс24, — идти сверху вниз. */
export const bitrixAppFields = (
    setup: CabinetBitrixAppConnection['setup'],
): BitrixAppField[] => [
    field(FIELD.type.label, FIELD.type.value),
    field(FIELD.installUrl, setup.installUrl, true),
    field(FIELD.selfFinish.label, FIELD.selfFinish.value),
    field(FIELD.handlerUrl, setup.handlerUrl, true),
    field(FIELD.mobile.label, FIELD.mobile.value),
    field(FIELD.menu.label, FIELD.menu.value, true),
    {
        ...field(FIELD.scopes.label, FIELD.scopes.value),
        items: setup.scopeLabels ?? setup.scopes,
    },
];

/** «28.12.2026, 22:28»; даты нет или она не разобралась — `null`. */
export const shortDateTime = (iso: string | null): string | null => {
    if (!iso) return null;
    const date = new Date(iso);
    return Number.isNaN(date.getTime())
        ? null
        : date.toLocaleString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          });
};

/** «Ключи сохранены 28.12.2026, 22:28». */
export const keysSavedText = (
    keys: CabinetBitrixAppConnection['keys'],
): string => {
    const when = shortDateTime(keys.updatedAt);
    return when ? TEXT.keysSaved(when) : TEXT.keysSavedNoDate;
};

export interface InstallMark {
    text: string;
    tone: Tone;
}

/** Значки установки: стоит ли приложение и обновляется ли доступ. */
export const installMarks = (
    data: Pick<CabinetBitrixAppConnection, 'install' | 'lastRefresh'>,
): InstallMark[] => {
    const { install, lastRefresh } = data;
    if (!install.installed) return [{ text: TEXT.notInstalled, tone: 'muted' }];

    const installedAt = shortDateTime(install.installedAt);
    const marks: InstallMark[] = [
        {
            text: installedAt
                ? TEXT.installed(installedAt)
                : TEXT.installedNoDate,
            tone: 'success',
        },
    ];
    if (lastRefresh) {
        const at = shortDateTime(lastRefresh.at) ?? '';
        marks.push(
            lastRefresh.ok
                ? { text: TEXT.refreshed(at).trim(), tone: 'success' }
                : { text: TEXT.notRefreshed(at).trim(), tone: 'warning' },
        );
    }
    return marks;
};
