'use client';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import type { OnecCatalogItem } from '../../model';
import { OnecCatalogItemEditForm } from './OnecCatalogItemEditForm';

export interface OnecCatalogItemEditDialogProps {
    portalId: number;
    /** Элемент на правку; `null` — окно закрыто. */
    item: OnecCatalogItem | null;
    onClose: () => void;
}

/** Окно правки элемента; форма пересоздаётся на каждый элемент. */
export function OnecCatalogItemEditDialog({
    portalId,
    item,
    onClose,
}: OnecCatalogItemEditDialogProps) {
    return (
        <Dialog open={item !== null} onOpenChange={open => !open && onClose()}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Элемент справочника</DialogTitle>
                    <DialogDescription>
                        Правка живёт до следующей загрузки выгрузки: если в 1С
                        значение другое, загрузка вернёт его.
                    </DialogDescription>
                </DialogHeader>
                {item && (
                    <OnecCatalogItemEditForm
                        key={item.id}
                        portalId={portalId}
                        item={item}
                        onClose={onClose}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}
