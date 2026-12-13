'use client';

import { ArrowLeft } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { isDigestTaskMetric } from '@/modules/entities/digest';
import type { DigestDrillTarget } from '../../lib/digest-drill.util';
import { useDrillScreen } from '../hooks/use-drill-screen';
import { DrillRecordsView } from './DrillRecordsView';
import { DrillTasksView } from './DrillTasksView';

interface DigestDrillScreenProps {
    target: DigestDrillTarget;
    onBack: () => void;
}

/**
 * «Что за числом»: вместо обычного вида дайджеста — список того, что стоит
 * за числом сотрудника (задачи Битрикса или записи KPI), с поиском и
 * страницами; «Назад» возвращает на ту же вкладку и прокрутку.
 */
export const DigestDrillScreen = ({ target, onBack }: DigestDrillScreenProps) => {
    const screen = useDrillScreen(target);
    const { code } = target;
    return (
        <SectionCard
            surface="glass"
            title={screen.title}
            description={screen.description}
            wrapActions
            actions={
                <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" onClick={onBack}>
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Назад к дайджесту
                </Button>
            }
        >
            {screen.row ? (
                <div className="space-y-3">
                    <Input
                        value={screen.search}
                        onChange={event => screen.setSearch(event.target.value)}
                        placeholder="Поиск по названию, комментарию…"
                        className="h-8 max-w-sm text-sm"
                    />
                    {isDigestTaskMetric(code) ? (
                        <DrillTasksView employee={screen.row.employee} code={code} query={screen.query} />
                    ) : (
                        <DrillRecordsView employee={screen.row.employee} code={code} query={screen.query} />
                    )}
                </div>
            ) : (
                <p className="py-3 text-sm text-muted-foreground">
                    Сотрудника нет в текущей выборке — вернитесь к дайджесту.
                </p>
            )}
        </SectionCard>
    );
};
