import { START_ERRORS, type StartError } from '../../consts/init-errors';
import type { RootState } from '../../model/store';

/** Ошибка, с которой приложение не запускается; остальные оно показывает само. */
export const selectStartError = ({ app }: RootState): StartError | null =>
    (app.error.status &&
        START_ERRORS.find(code => code === app.error.message)) ||
    null;
