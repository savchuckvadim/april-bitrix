import { letterLinkView } from '@/modules/entities/portal/people/lib/view/issued-link.view';
import type { IssuedLinkView } from '@/modules/entities/portal/people/model';
import {
    OWNER_LINK_PURPOSE,
    START_RESULT as TEXT,
} from '../../consts/start.const';
import type {
    StartConnectionResult,
    StartedConnectionOwner,
} from '../../model';

export interface StartResultView {
    title: string;
    /** Что создано или найдено — по предложению на каждое. */
    lines: string[];
    /** Выпущенная ссылка владельцу; выпускать было нечего — null. */
    link: IssuedLinkView | null;
}

/** «Петров Иван, ivan@client.ru»; имени нет — сервер называет по почте. */
const ownerTitle = ({ name, email }: StartedConnectionOwner): string =>
    name.trim() === email ? email : `${name.trim()}, ${email}`;

/** Ссылка владельцу: ушло ли письмо и что по ней сделать. */
export const ownerLinkView = ({
    email,
    link,
}: StartedConnectionOwner): IssuedLinkView | null => {
    if (!link) return null;
    const letter = link.emailSent
        ? TEXT.letterSent(email)
        : TEXT.letterNotSent;
    return {
        ...letterLinkView(link.kind, link),
        note: `${letter} ${OWNER_LINK_PURPOSE[link.kind]}`,
    };
};

/** Кто владелец; ссылки нет — почему письмо не понадобилось. */
const ownerLines = (
    owner: StartedConnectionOwner | null | undefined,
): string[] => {
    if (!owner) return [TEXT.ownerSkipped];
    const who = owner.created
        ? TEXT.ownerCreated(ownerTitle(owner))
        : TEXT.ownerExisted(ownerTitle(owner));
    if (owner.link) return [who];
    if (!owner.emailVerified) return [who, TEXT.ownerWaiting];
    return owner.created ? [who, TEXT.ownerReady] : [who];
};

const resultTitle = (
    { domain, createdPortal }: StartConnectionResult,
    isKnownPortal: boolean,
): string => {
    if (isKnownPortal) return TEXT.attached;
    return createdPortal ? TEXT.created(domain) : TEXT.existed(domain);
};

/**
 * Итог отправки формы.
 *
 * isKnownPortal — форму открыли у заведённого портала: сообщать, что он
 * «уже был», незачем, новое здесь — его организация.
 */
export const startResultView = (
    result: StartConnectionResult,
    isKnownPortal = false,
): StartResultView => {
    const { clientName, createdClient, owner } = result;
    return {
        title: resultTitle(result, isKnownPortal),
        lines: [
            createdClient
                ? TEXT.clientCreated(clientName)
                : TEXT.clientTaken(clientName),
            ...ownerLines(owner),
        ],
        link: owner ? ownerLinkView(owner) : null,
    };
};
