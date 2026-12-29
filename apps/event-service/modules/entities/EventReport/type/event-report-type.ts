export enum EV_REPORT_PROP {
    NORESULT_REASON = 'noresultReason',
    COMMENT = 'comment',
}

export type EventReportSelectItem = {
    id: number;
    code: string;
    name: string;
    isActive: boolean;
};

export type EventReportSelect = {
    items: EventReportSelectItem[];
    current: EventReportSelectItem;
    default: EventReportSelectItem;
    isActive: boolean;
    isChanged: boolean;
};

export type EventReportStateReport = {
    [EV_REPORT_PROP.NORESULT_REASON]: EventReportSelect;
    [EV_REPORT_PROP.COMMENT]: string;
};
