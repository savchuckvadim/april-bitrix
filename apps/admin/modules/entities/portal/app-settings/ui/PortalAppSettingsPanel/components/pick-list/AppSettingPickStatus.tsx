'use client';

import { Button } from '@workspace/ui/components/button';
import type {
    PickListStatus,
    PickListTexts,
} from '../../../../lib/setting-pick-list';

interface AppSettingPickStatusProps {
    status: PickListStatus;
    texts: PickListTexts;
    /** Выбранные коды — видны и до загрузки списка. */
    selected: readonly string[];
    onRetry: () => void;
}

/** Строка под поиском: что выбрано, грузится ли список и чем кончилось. */
export const AppSettingPickStatus = ({
    status,
    texts,
    selected,
    onRetry,
}: AppSettingPickStatusProps) => {
    if (status === 'idle') {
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
                <p className="text-xs text-muted-foreground">{texts.idle}</p>
            </div>
        );
    }
    if (status === 'loading') {
        return <p className="text-sm text-muted-foreground">{texts.loading}</p>;
    }
    if (status === 'failed') {
        return (
            <div className="flex items-center gap-2">
                <p className="text-sm text-destructive">{texts.failed}</p>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRetry}
                >
                    Повторить
                </Button>
            </div>
        );
    }
    return <p className="text-xs text-muted-foreground">{texts.ready}</p>;
};
