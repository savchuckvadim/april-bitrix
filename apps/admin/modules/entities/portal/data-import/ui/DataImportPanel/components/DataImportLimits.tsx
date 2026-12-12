'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import {
    AppSettingField,
    PORTAL_APP_CODE,
    usePortalAppSettings,
    useSavePortalAppSettings,
    type PortalAppSettingValue,
} from '@/modules/entities/portal/app-settings';
import { DATA_IMPORT_TEXT } from '../../../consts/data-import.const';
import { pickLimitDescriptors } from '../../../lib/data-import-view';

/**
 * Лимиты загрузки портала — те же настройки kpi-sales и те же ручки, что в
 * «Настройках приложений» (своего хранения у страницы нет).
 */
export const DataImportLimits = ({ portalId }: { portalId: number }) => {
    const settings = usePortalAppSettings(portalId);
    const save = useSavePortalAppSettings();
    const [draft, setDraft] = useState<Record<string, PortalAppSettingValue>>(
        {},
    );
    const limits = useMemo(
        () =>
            pickLimitDescriptors(
                settings.data?.apps.find(
                    block => block.appCode === PORTAL_APP_CODE['kpi-sales'],
                )?.settings,
            ),
        [settings.data],
    );
    const hasChanges = Object.keys(draft).length > 0;

    const onSave = () =>
        save.mutate(
            {
                portalId,
                appCode: PORTAL_APP_CODE['kpi-sales'],
                values: draft,
            },
            { onSuccess: () => setDraft({}) },
        );

    return (
        <SectionCard
            title={DATA_IMPORT_TEXT.limitsTitle}
            description={DATA_IMPORT_TEXT.limitsDescription}
            actions={
                <Button
                    size="sm"
                    disabled={!hasChanges || save.isPending}
                    onClick={onSave}
                >
                    {save.isPending ? DATA_IMPORT_TEXT.saving : DATA_IMPORT_TEXT.save}
                </Button>
            }
        >
            {settings.isLoading && (
                <p className="text-sm text-muted-foreground">
                    {DATA_IMPORT_TEXT.limitsLoading}
                </p>
            )}
            {!settings.isLoading && limits.length === 0 && (
                <p className="text-sm text-muted-foreground">
                    {DATA_IMPORT_TEXT.limitsMissing}
                </p>
            )}
            <div className="space-y-4">
                {limits.map(descriptor => (
                    <AppSettingField
                        key={descriptor.code}
                        descriptor={descriptor}
                        draft={draft[descriptor.code]}
                        onChange={value =>
                            setDraft(current => ({
                                ...current,
                                [descriptor.code]: value,
                            }))
                        }
                    />
                ))}
            </div>
            <Link
                href={`/portal/${portalId}/app-settings`}
                className="mt-4 inline-block text-sm text-primary underline underline-offset-2"
            >
                {DATA_IMPORT_TEXT.openAppSettings}
            </Link>
        </SectionCard>
    );
};
