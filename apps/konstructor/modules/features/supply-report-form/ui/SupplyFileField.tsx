'use client';

import { ExternalLink, Paperclip, X } from 'lucide-react';
import { MicroSpinner } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { Label } from '@workspace/ui/components/label';
import type { SupplyFormItem } from '@/modules/entities/supply-report-document';
import { useSupplyFile } from '../hooks/use-supply-file';

export interface SupplyFileFieldProps {
    item: SupplyFormItem;
    /** Файл сейчас пишется в сделку */
    saving?: boolean;
}

/** Файл формы отчёта: приложенный виден по имени, его можно открыть, заменить и убрать. */
export const SupplyFileField = ({ item, saving }: SupplyFileFieldProps) => {
    const file = useSupplyFile(item);
    const id = `supply-${item.code}`;

    return (
        <div className="flex min-w-0 flex-col gap-1">
            <Label htmlFor={id} className="flex items-center gap-1">
                {item.name}
                {item.isRequired ? <span className="text-destructive">*</span> : null}
                {saving ? <MicroSpinner size={12} /> : null}
            </Label>
            <input
                ref={file.inputRef}
                id={id}
                type="file"
                className="sr-only"
                tabIndex={-1}
                disabled={item.isDisable}
                onChange={file.onPicked}
            />
            <div className="flex min-h-9 min-w-0 items-center gap-1 rounded-md border border-input px-2">
                <Paperclip className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                {file.name ? (
                    <span className="min-w-0 flex-1 truncate text-sm" title={file.name}>
                        {file.name}
                    </span>
                ) : (
                    <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">Файл не приложен</span>
                )}
                {file.href ? (
                    <Button asChild variant="ghost" size="icon" className="size-7 shrink-0">
                        <a href={file.href} target="_blank" rel="noreferrer" title="Открыть файл" aria-label="Открыть файл">
                            <ExternalLink className="size-3.5" />
                        </a>
                    </Button>
                ) : null}
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 shrink-0 px-2 text-xs"
                    disabled={item.isDisable || saving}
                    onClick={file.choose}
                >
                    {file.name ? 'Заменить' : 'Выбрать'}
                </Button>
                {file.name ? (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0"
                        title="Убрать файл"
                        aria-label="Убрать файл"
                        disabled={item.isDisable || saving}
                        onClick={file.remove}
                    >
                        <X className="size-3.5" />
                    </Button>
                ) : null}
            </div>
        </div>
    );
};
