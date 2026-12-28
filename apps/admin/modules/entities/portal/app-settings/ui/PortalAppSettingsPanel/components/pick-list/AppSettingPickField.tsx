'use client';

import type { ReactNode } from 'react';
import { Input } from '@workspace/ui/components/input';
import { usePickList } from '../../../../lib/hooks/use-pick-list';
import type {
    PickItem,
    PickListStatus,
    PickListTexts,
} from '../../../../lib/setting-pick-list';
import type { PortalAppSettingValue } from '../../../../model';
import { AppSettingPickOption } from './AppSettingPickOption';
import { AppSettingPickStatus } from './AppSettingPickStatus';

interface AppSettingPickFieldProps<T extends PickItem> {
    /** Действующее значение: коды через запятую либо null (не задано). */
    value: PortalAppSettingValue;
    onChange: (value: PortalAppSettingValue) => void;
    items: readonly T[];
    status: PickListStatus;
    texts: PickListTexts;
    /** В настройке одно значение: отметка заменяет прежнюю. */
    single?: boolean;
    /** Пометка строки после кода. */
    renderNote?: (item: T) => ReactNode;
    /** Владелец начал поиск — пора читать список с портала. */
    onOpen: () => void;
    onRetry: () => void;
}

/**
 * Выбор значений настройки из живого списка портала вместо ввода кодов
 * руками: опечатка в коде молча означала бы «ничего не выбрано».
 *
 * Список — поход в Битрикс портала, поэтому он читается только после клика в
 * поиск: группы настроек свёрнуты, но поля в них смонтированы, и иначе каждое
 * открытие страницы ходило бы в портал.
 */
export const AppSettingPickField = <T extends PickItem>({
    value,
    onChange,
    items,
    status,
    texts,
    single = false,
    renderNote,
    onOpen,
    onRetry,
}: AppSettingPickFieldProps<T>) => {
    const list = usePickList({
        value,
        onChange,
        items,
        loaded: status === 'ready',
        single,
    });

    return (
        <div className="w-full max-w-xl space-y-2">
            <Input
                placeholder={texts.search}
                value={list.query}
                onFocus={onOpen}
                onChange={event => list.setQuery(event.target.value)}
            />
            <AppSettingPickStatus
                status={status}
                texts={texts}
                selected={list.selected}
                onRetry={onRetry}
            />

            {list.shown.length > 0 && (
                <div className="max-h-64 space-y-1 overflow-y-auto rounded border p-2">
                    {list.shown.map(item => (
                        <AppSettingPickOption
                            key={item.id}
                            item={item}
                            checked={list.picked.has(item.id)}
                            onToggle={list.toggle}
                            note={renderNote?.(item)}
                        />
                    ))}
                    {list.hiddenCount > 0 && (
                        <p className="pt-1 text-xs text-muted-foreground">
                            {texts.hidden(list.hiddenCount)}
                        </p>
                    )}
                </div>
            )}

            {list.missing.length > 0 && (
                <div className="space-y-1">
                    <p className="text-xs text-amber-600">{texts.missing}</p>
                    {list.missing.map(id => (
                        <AppSettingPickOption
                            key={id}
                            item={{ id, name: '' }}
                            checked
                            onToggle={list.toggle}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};
