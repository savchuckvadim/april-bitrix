'use client';

import { Loader2, Search } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { useInnLookup } from '../lib/hooks/use-inn-lookup';
import type { RqFieldValues } from '../lib/rq-lookup.util';
import type { RQ_TYPE, RqItem } from '../model/types';
import { RqLookupChoice } from './RqLookupChoice';
import { RqLookupNote } from './RqLookupNote';
import { RqLookupReplace } from './RqLookupReplace';

export interface RqInnLookupProps {
    /** ИНН, как он сейчас в окне. */
    inn: string;
    recordType: RQ_TYPE | undefined;
    fields: readonly RqItem[];
    /** Значения полей окна: ввод менеджера уже учтён. */
    values: RqFieldValues;
    /** Записать значение в поле окна, как при ручном вводе. */
    onChange: (code: string, value: string) => void;
    /** Пересчитать падежи и ФИО, как при уходе из поля. */
    onBlur: (code: string, value: string) => void;
}

/**
 * Кнопка «Заполнить по ИНН» под полем ИНН и всё, что она показывает. Поиск
 * выключен: кнопки нет, а причина отказа, если она только что пришла, остаётся.
 */
export const RqInnLookup = (props: RqInnLookupProps) => {
    const lookup = useInnLookup(props);
    const { view, failure } = lookup;
    if (!lookup.enabled) return failure ? <RqLookupNote tone="error">{failure.message}</RqLookupNote> : null;

    return (
        <div className="space-y-2">
            <Button type="button" variant="outline" size="sm" disabled={!lookup.canRun} onClick={lookup.run}>
                {lookup.busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                Заполнить по ИНН
            </Button>
            {failure ? <RqLookupNote tone="error">{failure.message}</RqLookupNote> : null}
            {view.kind === 'empty' ? (
                <RqLookupNote tone="info">По этому ИНН ничего не найдено. Заполните данные вручную.</RqLookupNote>
            ) : null}
            {view.kind === 'choose' ? <RqLookupChoice items={view.items} onChoose={lookup.choose} /> : null}
            {view.kind === 'replace' ? (
                <>
                    {view.plan.warnings.map(text => (
                        <RqLookupNote key={text} tone="warning">
                            {text}
                        </RqLookupNote>
                    ))}
                    <RqLookupReplace
                        changes={lookup.replaceChanges}
                        onConfirm={lookup.confirmReplace}
                        onKeep={lookup.keepMine}
                    />
                </>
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
                            ? `Заполнено полей: ${view.count}. Проверьте данные и сохраните реквизит.`
                            : 'Все поля уже заполнены этими данными.'}
                    </RqLookupNote>
                    {view.addressLine ? (
                        <RqLookupNote tone="info">{`Юридический адрес запишется после сохранения: ${view.addressLine}`}</RqLookupNote>
                    ) : null}
                </>
            ) : null}
        </div>
    );
};
