import { describe, expect, it } from 'vitest';
import { START_ERROR_TEXT } from '../../consts/start-error-text';
import {
    NO_FRAME_USER_ERROR,
    NOT_IN_BITRIX_ERROR,
    START_ERRORS,
} from '../../consts/init-errors';
import type { RootState } from '../../model/store';
import { selectStartError } from './start-error.util';

const stateWith = (status: boolean, message: string) =>
    ({ app: { error: { status, message } } }) as unknown as RootState;

describe('selectStartError', () => {
    it.each(START_ERRORS)('%s — вместо приложения экран с текстом', code => {
        expect(selectStartError(stateWith(true, code))).toBe(code);
        expect(START_ERROR_TEXT[code].title).not.toBe('');
    });

    it('другую ошибку приложение показывает само', () => {
        expect(
            selectStartError(stateWith(true, 'Ошибка инициализации приложения')),
        ).toBeNull();
    });

    it('ошибка снята — экрана нет', () => {
        expect(selectStartError(stateWith(false, NOT_IN_BITRIX_ERROR))).toBeNull();
        expect(selectStartError(stateWith(false, NO_FRAME_USER_ERROR))).toBeNull();
    });
});
