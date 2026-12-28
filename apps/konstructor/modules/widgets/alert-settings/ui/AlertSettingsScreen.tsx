'use client';

import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Screen, ScreenHeader } from '@/modules/shared';
import { useAlertSettings } from '../hooks/use-alert-settings';
import { AlertGroupCard } from './AlertGroupCard';

export interface AlertSettingsScreenProps {
    /** Переключатель разделов настроек над заголовком. */
    tabs?: ReactNode;
}

/**
 * Личная строгость предупреждений о составе: сотрудник выбирает её для
 * наполнения и для Legal Tech. Общая для отдела задаётся в админке портала.
 */
export const AlertSettingsScreen = ({ tabs }: AlertSettingsScreenProps) => {
    const settings = useAlertSettings();

    return (
        <Screen width="full" className="gap-4">
            {tabs}
            <ScreenHeader
                title="Предупреждения"
                description="Насколько строго конструктор показывает вам ошибки в составе комплекта. Выбор закреплён за вами и действует на любом компьютере."
                actions={
                    <Button variant="ghost" onClick={settings.back}>
                        <ArrowLeft aria-hidden />
                        Назад
                    </Button>
                }
            />
            <div className="grid gap-4 lg:grid-cols-2">
                {settings.groups.map(group => (
                    <AlertGroupCard
                        key={group.code}
                        group={group}
                        onChange={value => settings.setLevel(group.code, value)}
                    />
                ))}
            </div>
            <p className="text-xs text-muted-foreground">
                Советы «можно добавить ещё» и «собран нестандартно» всегда жёлтые. С тумблером «Без правил» ошибки
                видны, а шаги открыты. В экспресс-счёте шаги открыты всегда.
            </p>
        </Screen>
    );
};
