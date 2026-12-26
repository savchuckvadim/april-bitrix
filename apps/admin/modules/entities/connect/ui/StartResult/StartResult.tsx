'use client';

import Link from 'next/link';
import { Button } from '@workspace/ui/components/button';
import { IssuedLinkBox } from '@/modules/entities/portal/people/ui/PeoplePanel/components/dialogs/IssuedLinkBox';
import { connectPortalHref } from '../../consts/connect-routes.const';
import { START_RESULT as TEXT } from '../../consts/start.const';
import { startResultView } from '../../lib/view/start-result.view';
import type { StartConnectionResult } from '../../model';

interface StartResultProps {
    result: StartConnectionResult;
    /** Форму открыли у заведённого портала. */
    isKnownPortal?: boolean;
    /** Завести ещё одно; не передано — кнопки нет. */
    onAnother?: () => void;
}

/**
 * Итог подключения: что создано, ушло ли письмо владельцу и ссылка, если
 * её нужно передать самому. Дальше — шаги портала: мастер сам откроет первый
 * не сделанный.
 */
export const StartResult = ({
    result,
    isKnownPortal = false,
    onAnother,
}: StartResultProps) => {
    const { title, lines, link } = startResultView(result, isKnownPortal);

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1 text-sm" role="status">
                <p className="font-medium text-success">{title}</p>
                {lines.map(line => (
                    <p key={line}>{line}</p>
                ))}
            </div>
            {link && <IssuedLinkBox link={link} />}
            <div className="flex flex-wrap gap-2">
                <Button asChild size="sm">
                    <Link href={connectPortalHref(result.portalId)}>
                        {TEXT.proceed}
                    </Link>
                </Button>
                {onAnother && (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={onAnother}
                    >
                        {TEXT.another}
                    </Button>
                )}
            </div>
        </div>
    );
};
