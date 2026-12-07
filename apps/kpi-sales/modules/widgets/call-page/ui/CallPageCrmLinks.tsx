import { ExternalLink } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import type { CallPageCallDto } from '@/modules/entities/call-page';
import { CALL_PAGE_HEADER_TEXT as T } from '../lib/call-page-header.texts';

interface CallPageCrmLinksProps {
    call: Pick<CallPageCallDto, 'crmUrl' | 'smartUrl'>;
}

/**
 * Ссылки шапки в Битрикс24: сделка или лид звонка — заметной кнопкой (по
 * ней руководитель идёт к клиенту), карточка разбора — обычной ссылкой.
 * Обе открываются только у сотрудника портала. Ссылок нет — ничего.
 */
export const CallPageCrmLinks = ({ call }: CallPageCrmLinksProps) => {
    if (!call.crmUrl && !call.smartUrl) return null;
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {call.crmUrl && (
                <Button asChild variant="outline" size="sm">
                    <a href={call.crmUrl} target="_blank" rel="noreferrer">
                        {T.crm}
                        <ExternalLink aria-hidden />
                    </a>
                </Button>
            )}
            {call.smartUrl && (
                <a
                    className="text-sm text-primary hover:underline"
                    href={call.smartUrl}
                    target="_blank"
                    rel="noreferrer"
                >
                    {T.smart}
                </a>
            )}
        </div>
    );
};
