'use client';

import { useMemo, useState } from 'react';
import { MicroSegmented } from '@workspace/april-ui/fields';
import { EVENT_TAGS_TEXT } from '../../../consts/event-tags.const';
import { savedEventTagCodes } from '../../../lib/event-tags';
import type { PortalAppSettingValue } from '../../../model';
import { AppSettingJsonField } from './AppSettingJsonField';
import { EventTagsForm } from './event-tags/EventTagsForm';

const TAB = { form: 'form', json: 'json' } as const;
type Tab = (typeof TAB)[keyof typeof TAB];

const TAB_OPTIONS = [
    { value: TAB.form, label: EVENT_TAGS_TEXT.tabForm },
    { value: TAB.json, label: EVENT_TAGS_TEXT.tabJson },
];

interface AppSettingEventTagsFieldProps {
    portalId: number;
    /** Действующее значение: черновик либо сохранённое. */
    value: PortalAppSettingValue;
    /** Сохранённое на портале значение — по нему запираются коды. */
    savedValue: PortalAppSettingValue;
    onChange: (value: PortalAppSettingValue) => void;
    /** Отказ сервера по этой настройке при последнем сохранении. */
    serverError?: string | null;
}

/**
 * Каталог признаков событий (`editor: 'event-tags'`): вкладки «Форма» и
 * «JSON» над одним значением — правка в одной сразу видна в другой.
 */
export const AppSettingEventTagsField = ({
    portalId,
    value,
    savedValue,
    onChange,
    serverError,
}: AppSettingEventTagsFieldProps) => {
    const [tab, setTab] = useState<Tab>(TAB.form);
    const savedCodes = useMemo(() => savedEventTagCodes(savedValue), [savedValue]);

    return (
        <div className="w-full space-y-2">
            <MicroSegmented
                options={TAB_OPTIONS}
                value={tab}
                onChange={next => setTab(next === TAB.json ? TAB.json : TAB.form)}
                ariaLabel={EVENT_TAGS_TEXT.tabsLabel}
            />
            {tab === TAB.form ? (
                <>
                    <EventTagsForm
                        portalId={portalId}
                        value={value}
                        savedCodes={savedCodes}
                        onChange={onChange}
                    />
                    {serverError && (
                        <p role="alert" className="text-xs text-destructive">
                            {serverError}
                        </p>
                    )}
                </>
            ) : (
                <AppSettingJsonField value={value} onChange={onChange} serverError={serverError} />
            )}
        </div>
    );
};
