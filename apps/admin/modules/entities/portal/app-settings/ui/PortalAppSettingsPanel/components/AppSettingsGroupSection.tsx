'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ToneBadge } from '@workspace/april-ui/badges';
import { cn } from '@workspace/ui/lib/utils';
import { useLocationHash } from '@/modules/shared/lib';
import { MarkdownView } from '@/modules/shared/ui/markdown';
import { APP_SETTINGS_TEXT } from '../../../consts/app-settings.const';
import type { AppSettingsGroupView } from '../../../lib/settings-view';
import {
    groupAnchorId,
    groupHighlightOf,
    isGroupAnchored,
    resolveSettingsLink,
} from '../../../lib/settings-view';
import type { SettingSaveError } from '../../../lib/setting-save-error';
import type { PortalAppSettingValue } from '../../../model';
import { AppSettingField } from './AppSettingField';
import { AppSettingGroupRelations } from './AppSettingRelations';
import { AppSettingsGroupActions } from './group-actions/AppSettingsGroupActions';

interface AppSettingsGroupSectionProps {
    portalId: number;
    view: AppSettingsGroupView;
    /** Идёт поиск — секция раскрыта и показывает только найденное. */
    searching: boolean;
    draft: Record<string, PortalAppSettingValue>;
    onChange: (code: string, value: PortalAppSettingValue) => void;
    /** Отказ сервера при последнем сохранении — под полем своей настройки. */
    saveError?: SettingSaveError | null;
}

/**
 * Секция категории: заголовок со счётчиком «настроено» (у заметной
 * категории — цветная рамка, ярлык и строка пояснения прямо в заголовке,
 * видные без раскрытия), пояснение,
 * ссылки на связанные разделы админки, теория «Как это работает»
 * (свёрнута), хуки и PBX-поля категории и сами поля. Без поиска свёрнута —
 * в сотне ключей ориентируются по заголовкам; якорь адреса на категорию
 * (`#group-<код>`) или на её ключ (`#setting-<код>`) раскрывает секцию и
 * прокручивает к ней — по таким ссылкам ведут путеводитель и хуки.
 */
export const AppSettingsGroupSection = ({
    portalId,
    view,
    searching,
    draft,
    onChange,
    saveError,
}: AppSettingsGroupSectionProps) => {
    const [hash] = useLocationHash();
    const anchored = isGroupAnchored(
        hash,
        view.group.code,
        view.settings.map(setting => setting.code),
    );
    const ref = useRef<HTMLDetailsElement>(null);
    const highlight = groupHighlightOf(view.group);

    useEffect(() => {
        if (!anchored || !ref.current) return;
        const anchor = hash.replace(/^#/, '');
        const target = document.getElementById(anchor) ?? ref.current;
        target.scrollIntoView({ block: 'start' });
    }, [anchored, hash]);

    return (
        <details
            // Ключ со «searching»: раскрытость при поиске задаём сами, а при
            // выходе из поиска секция возвращается в свёрнутое состояние.
            key={`${view.group.code}-${searching ? 'search' : 'browse'}`}
            ref={ref}
            id={groupAnchorId(view.group.code)}
            open={searching || anchored || undefined}
            className={cn(
                'group scroll-mt-4 rounded-md border',
                highlight && 'border-2 border-primary/60 bg-primary/5',
            )}
        >
            <summary className="flex cursor-pointer list-none flex-col gap-1 px-3 py-2">
                <span className="flex items-center justify-between gap-2">
                    <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">
                            {view.group.title}
                        </span>
                        {highlight && (
                            <ToneBadge tone="primary" size="sm">
                                {highlight.label}
                            </ToneBadge>
                        )}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {searching
                            ? `найдено ${view.settings.length}`
                            : `настроено ${view.customized} из ${view.total}`}
                    </span>
                </span>
                {highlight?.note && (
                    <span className="text-xs text-primary">
                        {highlight.note}
                    </span>
                )}
            </summary>
            <div className="space-y-4 border-t px-3 py-3">
                {(view.group.description || view.group.links.length > 0) && (
                    <div className="space-y-1 text-xs text-muted-foreground">
                        {view.group.description && (
                            <p>{view.group.description}</p>
                        )}
                        {view.group.links.length > 0 && (
                            <p className="flex flex-wrap gap-x-3 gap-y-1">
                                {view.group.links.map(item => (
                                    <Link
                                        key={item.href}
                                        href={resolveSettingsLink(
                                            item.href,
                                            portalId,
                                        )}
                                        className="underline underline-offset-2 hover:text-foreground"
                                    >
                                        {item.title}
                                    </Link>
                                ))}
                            </p>
                        )}
                    </div>
                )}
                {view.group.theory && (
                    <details className="rounded-md bg-muted/40 px-3 py-2">
                        <summary className="cursor-pointer text-xs font-medium text-foreground">
                            {APP_SETTINGS_TEXT.theoryToggle}
                        </summary>
                        <MarkdownView
                            text={view.group.theory}
                            className="mt-2"
                        />
                    </details>
                )}
                <AppSettingGroupRelations
                    portalId={portalId}
                    hooks={view.group.hooks}
                    pbxFields={view.group.pbxFields}
                    stages={view.group.stages}
                />
                <AppSettingsGroupActions
                    groupCode={view.group.code}
                    portalId={portalId}
                />
                {view.settings.map(descriptor => (
                    <AppSettingField
                        key={descriptor.code}
                        descriptor={descriptor}
                        draft={draft[descriptor.code]}
                        onChange={value => onChange(descriptor.code, value)}
                        portalId={portalId}
                        serverError={
                            saveError?.setting === descriptor.code
                                ? saveError.message
                                : null
                        }
                    />
                ))}
            </div>
        </details>
    );
};
