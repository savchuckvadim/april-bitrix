import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { ConnectionNotice } from '../ConnectionNotice';
import { ConnectionNoticePill } from '../ConnectionNoticePill';
import { connectionStore } from '../connection.store';

afterEach(() => connectionStore.reset());

describe('плашка связи', () => {
    it('на сервере не рисуется, даже если связь потеряна', () => {
        connectionStore.markDown('back');

        expect(renderToStaticMarkup(createElement(ConnectionNotice))).toBe('');
    });

    it.each([
        [
            'restoring',
            'Связь с сервером восстанавливается. Подождите немного — страница продолжит работу сама.',
        ],
        [
            'restored',
            'Связь восстановлена. Если действие не сохранилось — повторите его.',
        ],
    ] as const)('%s — свой текст, клики проходят насквозь', (phase, text) => {
        const markup = renderToStaticMarkup(
            createElement(ConnectionNoticePill, { phase }),
        );

        expect(markup).toContain(text);
        expect(markup).toContain('role="status"');
        expect(markup).toContain('aria-live="polite"');
        expect(markup).toContain('pointer-events-none');
    });
});
