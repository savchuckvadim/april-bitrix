'use client';

import { ScreenBackButton, ScreenHeader } from '@/modules/shared';
// прямым путём: ссылка нужна только шагам экспресс-счёта, в баррель (и стартовый чанк) она не идёт
import { FullBuildLink } from '@/modules/shared/ui/Screen/FullBuildLink';
import { useInvoiceIssueHeader } from '../hooks/use-invoice-issue-header';
import { InvoiceIssueRegionField } from './InvoiceIssueRegionField';

/** Заголовок формы: регион, если сборки ещё нет, «К полной сборке» у экспресс-счёта и «Назад», когда над формой нет строки шагов. */
export const InvoiceIssueHeader = () => {
    const header = useInvoiceIssueHeader();

    return (
        <ScreenHeader
            title="Выставить счёт"
            actions={
                <>
                    {header.needsRegion ? <InvoiceIssueRegionField /> : null}
                    {header.hasFullBuild ? (
                        <FullBuildLink disabled={header.isBackDisabled} onClick={header.toFullBuild} />
                    ) : null}
                    {header.hasOwnBack ? (
                        <ScreenBackButton
                            label={header.backLabel}
                            disabled={header.isBackDisabled}
                            onClick={header.back}
                        />
                    ) : null}
                </>
            }
        />
    );
};
