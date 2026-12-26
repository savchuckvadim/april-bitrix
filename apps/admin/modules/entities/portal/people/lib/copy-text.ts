import { toast } from 'sonner';
import { ISSUED_LINK_TEXT as TEXT } from '../consts/enroll.const';

/** Копирует текст и говорит, получилось ли: буфер бывает недоступен. */
export const copyText = async (value: string): Promise<void> => {
    try {
        await navigator.clipboard.writeText(value);
        toast.success(TEXT.copied);
    } catch {
        toast.error(TEXT.copyFailed);
    }
};
