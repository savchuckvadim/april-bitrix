'use client';

import { useState } from 'react';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { Input } from '@workspace/ui/components/input';
import { usePortal } from '@/modules/entities/portal/hooks';
import { useDealStages } from '../../../lib/hooks/use-deal-stages';
import {
    type DealStagePickMode,
    missingStageIds,
    orderPickableStages,
    parseStageIds,
} from '../../../lib/setting-deal-stages';
import { formatSettingList } from '../../../lib/setting-list';
import type { PortalAppSettingValue } from '../../../model';
import { AppSettingDealStagesStatus } from './AppSettingDealStagesStatus';

interface AppSettingDealStagesFieldProps {
    portalId: number;
    /** Сколько стадий кладётся в значение — по `pick` дескриптора. */
    mode: DealStagePickMode;
    /** Действующее значение: код стадии либо CSV кодов, либо null. */
    value: PortalAppSettingValue;
    onChange: (value: PortalAppSettingValue) => void;
}

/** Сколько стадий показывать без поиска: у воронки их бывает под два десятка. */
const LIST_LIMIT = 40;

/**
 * Настройка-стадии воронки: выбор из живых стадий «ОП Основной» портала, а
 * не ввод кода стадии руками.
 *
 * Зачем: такие стадии владелец портала завёл сам, и код им сгенерировал
 * Битрикс («Прозвон» = `C97:UC_YJOC8K`), поэтому в каноне portal-lib их нет
 * и подсказать код неоткуда. Опечатка молча означала бы «сделка не
 * двигается»: потребитель не нашёл бы стадию и оставил сделку на месте.
 *
 * Список стадий — поход в Битрикс портала, поэтому он грузится только
 * после клика в поиск, а не при открытии страницы настроек: группы там
 * свёрнуты, но компоненты в них смонтированы.
 */
export const AppSettingDealStagesField = ({
    portalId,
    mode,
    value,
    onChange,
}: AppSettingDealStagesFieldProps) => {
    const [query, setQuery] = useState('');
    const [requested, setRequested] = useState(false);
    const portal = usePortal(portalId);
    const stages = useDealStages(portalId, portal.data?.domain, {
        enabled: requested,
        retry: false,
    });

    const selected = parseStageIds(value);
    const picked = new Set(selected);
    const live = stages.data?.stages ?? [];
    const ordered = orderPickableStages(live, picked, query);
    const shown = ordered.slice(0, Math.max(LIST_LIMIT, picked.size));
    const hidden = ordered.length - shown.length;
    // Пока список не пришёл, «нет на портале» было бы неправдой.
    const missing = stages.isSuccess ? missingStageIds(selected, live) : [];

    /**
     * Отметить стадию. В одиночной настройке отметка ЗАМЕЩАЕТ прежнюю, а не
     * добавляется: иначе в значение попало бы «C97:A,C97:B», и потребитель
     * принял бы это за один несуществующий код стадии.
     */
    const toggle = (stageId: string, isPicked: boolean) => {
        if (!isPicked) {
            onChange(formatSettingList(selected.filter(id => id !== stageId)));
            return;
        }
        onChange(
            formatSettingList(
                mode === 'single' ? [stageId] : [...picked, stageId],
            ),
        );
    };

    return (
        <div className="w-full max-w-xl space-y-2">
            <Input
                placeholder="Поиск стадии по названию или коду"
                value={query}
                onFocus={() => setRequested(true)}
                onChange={event => setQuery(event.target.value)}
            />
            <AppSettingDealStagesStatus
                requested={requested}
                loading={stages.isLoading || portal.isLoading}
                failed={stages.isError}
                mode={mode}
                categoryName={stages.data?.categoryName ?? null}
                selected={selected}
                onRetry={() => void stages.refetch()}
            />

            {shown.length > 0 && (
                <div className="max-h-64 space-y-1 overflow-y-auto rounded border p-2">
                    {shown.map(stage => (
                        <label
                            key={stage.id}
                            className="flex items-center gap-2 text-sm"
                        >
                            <Checkbox
                                checked={picked.has(stage.id)}
                                onCheckedChange={checked =>
                                    toggle(stage.id, checked === true)
                                }
                            />
                            <span>{stage.name || stage.id}</span>
                            <code className="font-mono text-[11px] text-muted-foreground">
                                {stage.id}
                            </code>
                            {stage.code === null && (
                                <span
                                    className="text-[11px] text-muted-foreground"
                                    title={
                                        'Стадии нет в нашем каноне: её завёл ' +
                                        'владелец портала руками. Указать её ' +
                                        'можно только настройкой — ради таких ' +
                                        'стадий выбор и сделан.'
                                    }
                                >
                                    своя стадия портала
                                </span>
                            )}
                        </label>
                    ))}
                    {hidden > 0 && (
                        <p className="pt-1 text-xs text-muted-foreground">
                            Ещё стадий: {hidden} — уточните поиск.
                        </p>
                    )}
                </div>
            )}

            {missing.length > 0 && (
                <div className="space-y-1">
                    <p className="text-xs text-amber-600">
                        Выбраны, но на портале таких стадий нет — удалены или
                        воронку пересобрали:
                    </p>
                    {missing.map(id => (
                        <label key={id} className="flex items-center gap-2 text-sm">
                            <Checkbox
                                checked
                                onCheckedChange={() => toggle(id, false)}
                            />
                            <code className="font-mono text-[11px]">{id}</code>
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
};
