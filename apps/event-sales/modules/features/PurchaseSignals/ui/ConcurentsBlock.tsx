'use client';

import { FC } from 'react';
import { Spinner } from '@workspace/april-ui';
import { Label } from '@workspace/ui/components/label';
import { ChoiceChips } from '@/modules/shared/ui/ChoiceChips';
import type { PurchaseSignalsView } from '../lib/hooks/use-purchase-signals';
import { PurchaseDateInput } from './PurchaseDateInput';

/**
 * Содержимое «Конкурентов» без рамки карточки: кто держит клиента (чипы)
 * и до какого срока (оплачено до, договор до).
 *
 * Одно на два места: карточка «Конкуренты» в полях клиента и пункт «С
 * какой системой работает» отчёта о презентации. Состояние общее — хук
 * `usePurchaseSignals`: отметил в одном месте — видно в другом. Выбор и
 * даты пишутся в CRM сразу.
 */
export const ConcurentsBlock: FC<{ signals: PurchaseSignalsView }> = ({
    signals,
}) => (
    <div className="space-y-2">
        {signals.concurents.options.length > 0 && (
            <div className="space-y-1">
                <div className="flex items-center gap-2">
                    <Label className="text-xs text-muted-foreground">
                        Кто работает с клиентом
                    </Label>
                    {/* Выбор пишется в карточки клиента — без отклика
                        менеджер жал бы чип снова и снова. */}
                    {signals.concurents.isSaving && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Spinner size="sm" label="Сохраняем" />
                            Сохраняем…
                        </span>
                    )}
                </div>
                <ChoiceChips
                    ariaLabel="Конкуренты"
                    options={signals.concurents.options}
                    selected={signals.concurents.selected}
                    disabled={signals.concurents.isSaving}
                    onToggle={signals.concurents.toggle}
                />
            </div>
        )}

        {signals.concurentDates.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
                {signals.concurentDates.map(date => (
                    <PurchaseDateInput key={date.code} date={date} />
                ))}
            </div>
        )}
    </div>
);
