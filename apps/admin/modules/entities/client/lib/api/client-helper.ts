import { AdminClientGetAllClientsParams, ClientResponseDto, ClientWithRelationsResponseDto, CreateClientDto, UpdateClientDto, customAxios, getAdminClientManagement } from "@workspace/nest-admin-api";
import type { ClientOverview } from "../../model/overview";
import type { DeletionCheck, DeletionResult } from "@/modules/shared/ui/delete-check";

export class ClientHelper {
    private api: ReturnType<typeof getAdminClientManagement>;
    constructor() {
        this.api = getAdminClientManagement();
    }

    async getClients(dto: AdminClientGetAllClientsParams) {
        const response = await this.api.adminClientGetAllClients(dto);
        return response as ClientResponseDto[];
    }

    async createClient(dto: CreateClientDto) {
        const response = await this.api.adminClientCreateClient(dto);
        return response;
    }

    async updateClient(id: number, dto: UpdateClientDto) {
        const response = await this.api.adminClientUpdateClient(id, dto);
        return response;
    }

    /** Что мешает удалить клиента и что исчезнет вместе с ним. */
    getDeletionCheck(id: number): Promise<DeletionCheck> {
        return customAxios<DeletionCheck>({
            url: `/api/admin/clients/${id}/deletion`,
            method: "GET",
        });
    }

    deleteClient(id: number, name: string): Promise<DeletionResult> {
        return customAxios<DeletionResult>({
            url: `/api/admin/clients/${id}`,
            method: "DELETE",
            data: { name },
        });
    }

    /** Сводка организации: порталы, владельцы, люди (бэк: @lib/cabinet). */
    getOverview(id: number): Promise<ClientOverview> {
        return customAxios<ClientOverview>({
            url: `/api/admin/cabinet/clients/${id}`,
            method: "GET",
        });
    }

    async getClientById(id: number) {
        const response = await this.api.adminClientGetClientById(id);
        return response as ClientWithRelationsResponseDto;
    }

}
