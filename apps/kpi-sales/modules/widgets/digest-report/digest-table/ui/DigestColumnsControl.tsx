'use client';

import { Columns3 } from 'lucide-react';
import { IconAction } from '@workspace/april-ui';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@workspace/ui/components/popover';
import type { DigestColumnSettings } from '../hooks/use-digest-columns';
import { DigestColumnsList } from './DigestColumnsList';

interface DigestColumnsControlProps {
    settings: DigestColumnSettings;
}

/**
 * Кнопка «Колонки» в шапке таблицы (иконка, как действия шапки отчёта):
 * список колонок с галочками и «Показать все». Число на кнопке — сколько
 * колонок скрыто.
 */
export const DigestColumnsControl = ({ settings }: DigestColumnsControlProps) => (
    <Popover open={settings.open} onOpenChange={settings.setOpen}>
        {/* Триггер — обёртка: IconAction сам кладёт кнопку в подсказку. */}
        <PopoverTrigger asChild>
            <span className="inline-flex">
                <IconAction
                    icon={Columns3}
                    label="Колонки"
                    hint="Какие колонки показывать в таблице — во всех вкладках сразу"
                    count={settings.hiddenCount}
                    pressed={settings.open}
                />
            </span>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 p-3">
            <DigestColumnsList
                options={settings.options}
                onToggle={settings.toggle}
                onShowAll={settings.showAll}
            />
        </PopoverContent>
    </Popover>
);
