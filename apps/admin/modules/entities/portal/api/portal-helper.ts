import { AdminPortalGetAllPortalsParams, CreatePortalDto, customAxios, getAdminPortalManagement, UpdatePortalDto, } from "@workspace/nest-admin-api";
import type { DeletionCheck, DeletionResult } from "@/modules/shared/ui/delete-check";

export class PortalHelper {
    private api: ReturnType<typeof getAdminPortalManagement>;
    constructor() {
        this.api = getAdminPortalManagement();
    }

    async getPortals(dto: AdminPortalGetAllPortalsParams) {
        ;
        const response = await this.api.adminPortalGetAllPortals(dto);
        ;
        return response;
    }

    async createPortal(dto: CreatePortalDto) {
        const response = await this.api.adminPortalCreatePortal(dto);
        return response;
    }

    async updatePortal(id: number, dto: UpdatePortalDto) {
        const response = await this.api.adminPortalUpdatePortal(id, dto);
        return response;
    }

    /** Что мешает удалить портал и что исчезнет вместе с ним. */
    getDeletionCheck(id: number): Promise<DeletionCheck> {
        return customAxios<DeletionCheck>({
            url: `/api/admin/portals/${id}/deletion`,
            method: "GET",
        });
    }

    deletePortal(id: number, domain: string): Promise<DeletionResult> {
        return customAxios<DeletionResult>({
            url: `/api/admin/portals/${id}`,
            method: "DELETE",
            data: { domain },
        });
    }

    async getPortalById(id: number) {
        const response = await this.api.adminPortalGetPortalById(id);
        return response;
    }

}
