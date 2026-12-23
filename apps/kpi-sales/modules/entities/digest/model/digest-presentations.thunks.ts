import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { needsDigestPresentations } from '../lib/digest-presentations-mode.util';
import { fetchDigest } from './digest-thunks';

/**
 * Догрузить отложенные презентации (подвкладка «Презентации»/«Продажи»
 * открыта, на экране — `deferred`): тот же запрос с `now` повторным POST
 * без прелоадера — основа и задачи остаются на экране, бэк берёт их из
 * кэша частей и считает только презентации. Режим `now` и «загружается»
 * ставит fetchDigest (digestPresentationsModeOf, presentationsRequested).
 */
export const requestDigestPresentations =
    () => (dispatch: AppDispatch, getState: AppGetState) => {
        if (!needsDigestPresentations(getState().digest)) return;
        void dispatch(fetchDigest({ poll: true }));
    };
