'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@workspace/ui/components/tabs';
import { useOnecMappingsPanel } from '../../lib/hooks';
import { OnecMappingsTab } from '../OnecMappingsTab';

export interface OnecMappingsPanelProps {
    portalId: number;
}

/**
 * Страница «Соответствия 1С»: по вкладке на тип нашей сущности. Правки
 * копятся черновиком вкладки и уходят её кнопкой «Сохранить».
 */
export function OnecMappingsPanel({ portalId }: OnecMappingsPanelProps) {
    const panel = useOnecMappingsPanel(portalId);

    return (
        <div className="flex flex-col gap-5">
            <header className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold">Соответствия 1С</h1>
                <p className="max-w-3xl text-sm text-muted-foreground">
                    Наши комплекты, поставки, блоки, поставщики, менеджеры и
                    виды договора сопоставляются с элементами справочников 1С.
                    По этим соответствиям детализация счёта для 1С отдаёт GUID.
                </p>
                <p className="text-xs text-muted-foreground">
                    Портал: {panel.domain ?? '…'}
                </p>
            </header>

            <Tabs value={panel.entityType} onValueChange={panel.changeTab} className="gap-4">
                <TabsList className="h-auto flex-wrap">
                    {panel.tabs.map(tab => (
                        <TabsTrigger key={tab.type} value={tab.type}>
                            {tab.label}
                            {panel.hasDraft(tab.type) && (
                                <span
                                    aria-label="есть несохранённые правки"
                                    title="Есть несохранённые правки"
                                    className="size-1.5 rounded-full bg-warning"
                                />
                            )}
                        </TabsTrigger>
                    ))}
                </TabsList>
                {panel.tabs.map(tab => (
                    <TabsContent key={tab.type} value={tab.type}>
                        <OnecMappingsTab
                            portalId={portalId}
                            tab={tab}
                            draft={panel.draftOf(tab.type)}
                            updateDraft={panel.updateDraft}
                        />
                    </TabsContent>
                ))}
            </Tabs>
        </div>
    );
}
