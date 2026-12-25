'use client';

import { toast } from 'sonner';
import { AButton } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import { ISSUED_LINK_TEXT as TEXT } from '../../../../consts/enroll.const';
import type { IssuedLinkView } from '../../../../model';

/**
 * Выпущенная ссылка целиком и «Скопировать»: письмо могло не уйти, тогда её
 * передают сами.
 */
export const IssuedLinkBox = ({ link }: { link: IssuedLinkView }) => {
    const copy = () => {
        navigator.clipboard
            .writeText(link.value)
            .then(() => toast.success(TEXT.copied))
            .catch(() => toast.error(TEXT.copyFailed));
    };

    return (
        <div className="flex flex-col gap-2">
            <p
                className={cn(
                    'text-sm',
                    link.isWarning ? 'text-warning' : 'text-muted-foreground',
                )}
            >
                {link.note}
            </p>
            <code className="rounded bg-muted px-2 py-1 text-xs break-all">
                {link.value}
            </code>
            <div className="flex flex-wrap items-center gap-3">
                <div>
                    <AButton
                        title={TEXT.copy}
                        size="small"
                        clickHendler={copy}
                    />
                </div>
                {link.expires && (
                    <p className="text-xs text-muted-foreground">
                        {TEXT.expires(link.expires)}
                    </p>
                )}
            </div>
        </div>
    );
};
