'use client';

import { Button } from '@workspace/ui/components/button';
import { DialogFooter } from '@workspace/ui/components/dialog';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { useOnecCatalogItemForm } from '../../lib/hooks';
import type { OnecCatalogItem } from '../../model';

export interface OnecCatalogItemEditFormProps {
    portalId: number;
    item: OnecCatalogItem;
    onClose: () => void;
}

/** Поля правки: наименование и код; закрывается после ответа бэка. */
export function OnecCatalogItemEditForm({ portalId, item, onClose }: OnecCatalogItemEditFormProps) {
    const editor = useOnecCatalogItemForm(portalId, item, onClose);

    return (
        <div className="flex flex-col gap-4">
            <p className="font-mono text-xs text-muted-foreground">
                {item.catalog} · {item.guid ?? item.itemKey}
            </p>
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="onec-item-name">Наименование</Label>
                <Input
                    id="onec-item-name"
                    value={editor.form.name}
                    aria-invalid={editor.issue !== null}
                    onChange={event => editor.setName(event.target.value)}
                />
                {editor.issue && <p className="text-xs text-destructive">{editor.issue}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="onec-item-code">Код</Label>
                <Input
                    id="onec-item-code"
                    value={editor.form.code}
                    placeholder="Пусто — без кода"
                    onChange={event => editor.setCode(event.target.value)}
                />
            </div>
            <DialogFooter>
                <Button type="button" variant="outline" disabled={editor.isSaving} onClick={onClose}>
                    Отмена
                </Button>
                <Button type="button" disabled={!editor.canSave} onClick={editor.save}>
                    {editor.isSaving ? 'Сохраняем…' : 'Сохранить'}
                </Button>
            </DialogFooter>
        </div>
    );
}
