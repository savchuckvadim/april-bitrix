'use client';

import { Button } from '@workspace/ui/components/button';
import type { DealStagePickMode } from '../../../lib/setting-deal-stages';

interface AppSettingDealStagesStatusProps {
    /** Владелец уже попросил список (кликнул в поиск). */
    requested: boolean;
    loading: boolean;
    failed: boolean;
    /** Одна стадия или несколько — по `pick` дескриптора. */
    mode: DealStagePickMode;
    /** Название воронки из ответа: видно, чьи стадии показаны. */
    categoryName: string | null;
    /** Выбранные коды стадий — видны и до загрузки списка. */
    selected: string[];
    onRetry: () => void;
}

/**
 * Строка состояния под поиском стадии: что выбрано, грузится ли список и
 * чем кончилась загрузка. Список стадий тянется из Битрикса портала,
 * поэтому до клика в поиск его не просим — иначе каждое открытие настроек
 * ходило бы в портал за воронкой.
 */
export const AppSettingDealStagesStatus = ({
    requested,
    loading,
    failed,
    mode,
    categoryName,
    selected,
    onRetry,
}: AppSettingDealStagesStatusProps) => {
    if (!requested) {
        return (
            <div className="space-y-1 text-sm">
                {selected.length > 0 && (
                    <p>
                        Выбрано:{' '}
                        <code className="font-mono text-[11px]">
                            {selected.join(', ')}
                        </code>
                    </p>
                )}
                <p className="text-xs text-muted-foreground">
                    {mode === 'single'
                        ? 'Одна стадия. Список стадий воронки загрузится, когда начнёте поиск.'
                        : 'Несколько стадий. Список стадий воронки загрузится, когда начнёте поиск.'}
                </p>
            </div>
        );
    }
    if (loading) {
        return (
            <p className="text-sm text-muted-foreground">
                Загружаю стадии воронки…
            </p>
        );
    }
    if (failed) {
        return (
            <div className="flex items-center gap-2">
                <p className="text-sm text-destructive">
                    Не удалось загрузить стадии воронки портала.
                </p>
                <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                    Повторить
                </Button>
            </div>
        );
    }
    return (
        <p className="text-xs text-muted-foreground">
            {categoryName ? `Воронка «${categoryName}». ` : ''}
            {mode === 'single'
                ? 'Отметка заменяет прежнюю: в настройке одна стадия.'
                : 'Можно отметить несколько стадий.'}
        </p>
    );
};
