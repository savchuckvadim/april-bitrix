'use client';

import { useState } from 'react';
import { usePortal } from '@/modules/entities/portal/hooks';
import { dealStagePickTexts } from '../../../consts/setting-pick-texts.const';
import { useDealStages } from '../../../lib/hooks/use-deal-stages';
import type { DealStagePickMode } from '../../../lib/setting-deal-stages';
import { pickListStatusOf } from '../../../lib/setting-pick-list';
import type { PortalAppSettingValue } from '../../../model';
import { AppSettingPickField } from './pick-list/AppSettingPickField';

interface AppSettingDealStagesFieldProps {
    portalId: number;
    /** Сколько стадий кладётся в значение — по `pick` дескриптора. */
    mode: DealStagePickMode;
    /** Действующее значение: код стадии либо CSV кодов, либо null. */
    value: PortalAppSettingValue;
    onChange: (value: PortalAppSettingValue) => void;
}

/**
 * Настройка-стадии воронки: выбор из живых стадий «ОП Основной» портала, а
 * не ввод кода стадии руками.
 *
 * Зачем: такие стадии владелец портала завёл сам, и код им сгенерировал
 * Битрикс («Прозвон» = `C97:UC_YJOC8K`), поэтому в каноне portal-lib их нет
 * и подсказать код неоткуда. Опечатка молча означала бы «сделка не
 * двигается»: потребитель не нашёл бы стадию и оставил сделку на месте.
 */
export const AppSettingDealStagesField = ({
    portalId,
    mode,
    value,
    onChange,
}: AppSettingDealStagesFieldProps) => {
    const [requested, setRequested] = useState(false);
    const portal = usePortal(portalId);
    const stages = useDealStages(portalId, portal.data?.domain, {
        enabled: requested,
        retry: false,
    });

    return (
        <AppSettingPickField
            value={value}
            onChange={onChange}
            items={stages.data?.stages ?? []}
            status={pickListStatusOf(
                requested,
                stages.isLoading || portal.isLoading,
                stages.isSuccess,
            )}
            texts={dealStagePickTexts(mode, stages.data?.categoryName ?? null)}
            single={mode === 'single'}
            renderNote={stage =>
                stage.code === null && (
                    <span
                        className="text-[11px] text-muted-foreground"
                        title={
                            'Стадии нет в нашем каноне: её завёл владелец ' +
                            'портала руками. Указать её можно только ' +
                            'настройкой — ради таких стадий выбор и сделан.'
                        }
                    >
                        своя стадия портала
                    </span>
                )
            }
            onOpen={() => setRequested(true)}
            onRetry={() =>
                void (portal.isSuccess ? stages.refetch() : portal.refetch())
            }
        />
    );
};
