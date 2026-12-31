import { CalendarClock } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { Screen } from '@/modules/shared';

export interface SupplyReportPeriodStubProps {
    onDocuments: () => void;
}

/** Текущий период отдела сервиса: отчёт о поставке делают для следующего. */
export const SupplyReportPeriodStub = ({ onDocuments }: SupplyReportPeriodStubProps) => (
    <Screen width="narrow">
        <EmptyState
            icon={CalendarClock}
            title="Отчёт делают для следующего периода"
            description="Сейчас открыт комплект, с которым клиент уже работает. Выберите «Следующий период» у документов."
            actions={<Button onClick={onDocuments}>К документам</Button>}
        />
    </Screen>
);
