import { Button } from '@workspace/ui/components/button';
import { DELETE_CHECK_TEXT as TEXT } from './delete-check.const';

/** Закрыть окно, ничего не удаляя. */
export const DeleteCheckClose = ({ onClose }: { onClose: () => void }) => (
    <Button type="button" variant="ghost" onClick={onClose}>
        {TEXT.close}
    </Button>
);
