'use client';

import { Button } from '@workspace/ui/components/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { useSignerConfirm } from '../lib/hooks/use-signer-confirm';
import { SIGNER_CONFIRM_TITLE } from '../lib/utils/signer-confirm.util';

/**
 * Окно подписи поверх любого экрана и экрана загрузки: ответственного сделки
 * прочитать не удалось, документ уйдёт за подписью текущего пользователя,
 * только если он это подтвердит. Простой контрастный диалог, без стекла.
 */
export const SignerConfirmDialog = () => {
    const confirm = useSignerConfirm();
    return (
        <Dialog open={confirm.open}>
            <DialogContent
                showCloseButton={false}
                className="z-[60] sm:max-w-md"
                overlayClassName="z-[60]"
                onEscapeKeyDown={confirm.keepOpen}
                onInteractOutside={confirm.keepOpen}
            >
                <DialogHeader>
                    <DialogTitle>{SIGNER_CONFIRM_TITLE}</DialogTitle>
                    <DialogDescription className="text-foreground">{confirm.text}</DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2">
                    <Button type="button" variant="outline" onClick={confirm.retry}>
                        Повторить
                    </Button>
                    <Button type="button" onClick={confirm.signSelf}>
                        Подписать мной
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
