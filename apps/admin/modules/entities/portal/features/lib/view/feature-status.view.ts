import {
    FEATURE_STATUS_VIEW,
    REQUIREMENT_STATUS_VIEW,
    type StatusView,
} from '../../consts/feature-status.const';

/** Незнакомый статус показывается как пришёл, без цвета. */
const statusView = (
    known: Readonly<Record<string, StatusView>>,
    status: string,
): StatusView =>
    Object.entries(known).find(([code]) => code === status)?.[1] ?? {
        label: status,
        tone: 'muted',
    };

/** Значок статуса возможности. */
export const featureStatusView = (status: string): StatusView =>
    statusView(FEATURE_STATUS_VIEW, status);

/** Значок статуса строки «что нужно». */
export const requirementStatusView = (status: string): StatusView =>
    statusView(REQUIREMENT_STATUS_VIEW, status);
