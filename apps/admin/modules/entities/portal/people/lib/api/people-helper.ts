import { customAxios } from '@workspace/nest-admin-api';
import type {
    EnrollPayload,
    EnrollResponse,
    IssuedLink,
    PeopleResponse,
    TelegramLink,
    TelegramLinkPayload,
    UpdateListsPayload,
    UpdatePersonPayload,
} from '../../model';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/**
 * Сотрудники портала (бэк: `admin/cabinet/portals/:portalId/people`) — пути
 * руками поверх общего `customAxios`, как в разделе «Кабинет». Принять
 * заявку, снять доступ и выпустить ссылку на пароль — его же ручки, их
 * зовёт `CabinetHelper`.
 */
export class PeopleHelper {
    private base(portalId: number): string {
        return `/api/admin/cabinet/portals/${portalId}/people`;
    }

    /** refresh — перечитать сотрудников из Битрикс24 мимо кэша сервера. */
    list(portalId: number, refresh: boolean): Promise<PeopleResponse> {
        return customAxios<PeopleResponse>({
            url: this.base(portalId),
            method: 'GET',
            params: { refresh: refresh ? 1 : 0 },
        });
    }

    /** Завести одного или нескольких; сбой одного не отменяет остальных. */
    enroll(portalId: number, payload: EnrollPayload): Promise<EnrollResponse> {
        return customAxios<EnrollResponse>({
            url: this.base(portalId),
            method: 'POST',
            headers: JSON_HEADERS,
            data: payload,
        });
    }

    /** Роль и связь с сотрудником; ответ не нужен — список перечитывается. */
    async update(
        portalId: number,
        membershipId: string,
        payload: UpdatePersonPayload,
    ): Promise<void> {
        await customAxios<unknown>({
            url: `${this.base(portalId)}/${membershipId}`,
            method: 'PATCH',
            headers: JSON_HEADERS,
            data: payload,
        });
    }

    /**
     * Добавить в списки или убрать; меняются только присланные. Ответ не
     * нужен: на экране правка уже видна, дальше список перечитывается.
     */
    async updateLists(
        portalId: number,
        payload: UpdateListsPayload,
    ): Promise<void> {
        await customAxios<unknown>({
            url: `${this.base(portalId)}/lists`,
            method: 'PUT',
            headers: JSON_HEADERS,
            data: payload,
        });
    }

    telegramLink(
        portalId: number,
        payload: TelegramLinkPayload,
    ): Promise<TelegramLink> {
        return customAxios<TelegramLink>({
            url: `${this.base(portalId)}/telegram-link`,
            method: 'POST',
            headers: JSON_HEADERS,
            data: payload,
        });
    }

    confirmLink(portalId: number, membershipId: string): Promise<IssuedLink> {
        return customAxios<IssuedLink>({
            url: `${this.base(portalId)}/${membershipId}/confirm-link`,
            method: 'POST',
        });
    }
}
