'use client';

import { Loader2, Search } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { useBicLookup } from '../lib/hooks/use-bic-lookup';
import type { RqFieldValues } from '../lib/rq-lookup.util';
import type { RqItem } from '../model/types';
import { RqLookupNote } from './RqLookupNote';
import { RqLookupReplace } from './RqLookupReplace';

export interface RqBicLookupProps {
    /** БИК, как он сейчас в окне. */
    bic: string;
    fields: readonly RqItem[];
    /** Значения полей окна: ввод менеджера уже учтён. */
    values: RqFieldValues;
    /** Записать значение в поле окна, как при ручном вводе. */
    onChange: (code: string, value: string) => void;
}

/** Кнопка «Найти по БИК» под полем БИК: название банка, корреспондентский счёт, адрес. Выключенный поиск: ничего. */
export const RqBicLookup = (props: RqBicLookupProps) => {
    const lookup = useBicLookup(props);
    const { view, failure } = lookup;
    if (!lookup.enabled) return failure ? <RqLookupNote tone="error">{failure.message}</RqLookupNote> : null;

    return (
        <div className="space-y-2">
            <Button type="button" variant="outline" size="sm" disabled={!lookup.canRun} onClick={lookup.run}>
                {lookup.busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                Найти по БИК
            </Button>
            {failure ? <RqLookupNote tone="error">{failure.message}</RqLookupNote> : null}
            {lookup.notFound ? (
                <RqLookupNote tone="info">Банк с таким БИК не найден. Заполните данные вручную.</RqLookupNote>
            ) : null}
            {view.kind === 'replace' ? (
                <RqLookupReplace
                    changes={view.plan.replace}
                    onConfirm={lookup.confirmReplace}
                    onKeep={lookup.keepMine}
                />
            ) : null}
            {view.kind === 'done' ? (
                <>
                    {view.warnings.map(text => (
                        <RqLookupNote key={text} tone="warning">
                            {text}
                        </RqLookupNote>
                    ))}
                    <RqLookupNote tone="ok">
                        {view.count > 0
                            ? `Заполнено полей: ${view.count}. Проверьте данные и сохраните.`
                            : 'Все поля уже заполнены этими данными.'}
                    </RqLookupNote>
                </>
            ) : null}
        </div>
    );
};
