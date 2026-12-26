'use client';

import { copyText } from '@/modules/entities/portal/people/lib/copy-text';
import {
    useConfirmLetter,
    usePasswordLetter,
} from '@/modules/entities/portal/people/lib/hooks/use-person-actions';
import { letterLinkView } from '@/modules/entities/portal/people/lib/view/issued-link.view';
import type { IssuedLinkView } from '@/modules/entities/portal/people/model';
import type { OwnerLetterKind } from '../view/owner.view';

/**
 * Письмо владельцу. Сервер каждый раз выпускает новую ссылку и отправляет её
 * письмом: взять ссылку без письма нельзя, поэтому «скопировать» — то же
 * действие, только ссылка сразу попадает в буфер.
 */
export const useOwnerLetter = (
    portalId: number,
    kind: OwnerLetterKind,
    onIssued: (link: IssuedLinkView) => void,
) => {
    const password = usePasswordLetter(portalId);
    const confirm = useConfirmLetter(portalId);
    const letter = kind === 'password' ? password : confirm;

    return {
        issue: (membershipId: string, copy = false) =>
            letter.mutate(membershipId, {
                onSuccess: link => {
                    onIssued(letterLinkView(kind, link));
                    if (copy) void copyText(link.url);
                },
            }),
        isPending: letter.isPending,
    };
};
