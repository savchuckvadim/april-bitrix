import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { Bitrix } from '@workspace/bitrix';
import { getServiceTaskGroupId } from '@workspace/pbx';

export type RedirectTarget = 'deal' | 'company' | 'tasks';

const SERVICE_DEAL_CATEGORY = 'service_base';

/** Уход из формы в разделы портала с экрана «Готово». */
export const bxRedirect =
    (to: RedirectTarget) =>
    (_dispatch: AppDispatch, getState: AppGetState): void => {
        const { app, portal } = getState();
        const { domain } = app;

        let url = `https://${domain}/crm/${to}/list/`;

        if (to === 'deal') {
            const category = portal.portal?.bitrixDeal?.categories?.find(
                item => item.code === SERVICE_DEAL_CATEGORY,
            );
            if (category) {
                url = `https://${domain}/crm/deal/kanban/category/${category.bitrixId}/`;
            }
        }

        if (to === 'tasks') {
            url = `https://${domain}/workgroups/group/${getServiceTaskGroupId(domain)}/tasks/`;
        }

        const inFrame =
            Bitrix.getService()?.api.getInitializedData().inFrame ?? false;
        if (inFrame) {
            window.top.location.replace(url);
        } else {
            window.open(url);
        }
    };
