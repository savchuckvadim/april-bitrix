//reducer
export { portalReducer, portalActions } from './model/PortalSlice';
export { portalAPI } from './model/PortalService';
export { configurePortalSource } from './lib/portal-source';
export type { PortalSource } from './lib/portal-source';
export type {
    Portal,
    PBX_GROUP,
    PBXTasksGroup,
    PBXDeal,
    PBXList,
    PBXCompany,
    PBXLead,
    PBXDepartament,
    PBXField,
    PBXFieldItem,
    PBXCategory,
    PBXStage,
} from './type/portal-type';
