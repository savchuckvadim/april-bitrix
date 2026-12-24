'use client';

import type { ReactNode } from 'react';
import { DATA_IMPORT_TEXT } from '@/modules/entities/data-import';
import { PageFrame } from '@/modules/shared';
// Прямые пути, не index фич: нужны ряд вкладок и кнопки шапки (без стора отчёта).
import { ReportType } from '@/modules/feature/report-widget-type/ui/ReportType';
import { ReportSettingsLink } from '@/modules/feature/portal-view/ui/ReportSettingsLink';
import { SupportChatLink } from '@/modules/feature/portal-view/ui/SupportChatLink';

interface DataImportFrameProps {
    /** Стрелка «назад» в шапке; на списке загрузок её нет. */
    back?: ReactNode;
    children: ReactNode;
}

/**
 * Каркас страницы «Загрузка данных»: облегчённая шапка — название, справа
 * «Настройки отчёта» (руководителю группы и выше) и «Поддержка»; под ней ряд
 * вкладок отчёта — ни одна не активна, все ведут в отчёт или «Разборы звонков».
 */
export const DataImportFrame = ({ back, children }: DataImportFrameProps) => (
    <PageFrame
        title={DATA_IMPORT_TEXT.title}
        back={back}
        actions={
            <>
                <ReportSettingsLink />
                <SupportChatLink />
            </>
        }
        tabs={<ReportType page="data-import" />}
    >
        {children}
    </PageFrame>
);
