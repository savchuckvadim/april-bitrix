import { describe, expect, it } from 'vitest';
import type { ColorScheme } from '../color-schemes';
import {
    COLOR_SCHEME_STORAGE_KEY,
    parseStoredScheme,
    schemeChangedElsewhere,
} from '../scheme-sync';
import { planSchemeTheme, type SchemeThemeReason } from '../theme-memory';

describe('схема между окнами одного адреса', () => {
    it('ключ хранилища — тот же, что читал инлайн-скрипт и провайдер', () => {
        expect(COLOR_SCHEME_STORAGE_KEY).toBe('color-scheme');
    });

    it('знакомая схема из хранилища разбирается, мусор и пусто — нет', () => {
        expect(parseStoredScheme('black')).toBe('black');
        expect(parseStoredScheme('нет-такой')).toBeNull();
        expect(parseStoredScheme('')).toBeNull();
        expect(parseStoredScheme(null)).toBeNull();
    });

    it('в хранилище другая схема — её выбрали в соседнем окне', () => {
        expect(schemeChangedElsewhere('black', 'coqueta')).toBe('coqueta');
    });

    it('та же схема или мусор — принимать нечего', () => {
        expect(schemeChangedElsewhere('black', 'black')).toBeNull();
        expect(schemeChangedElsewhere('black', 'нет-такой')).toBeNull();
        expect(schemeChangedElsewhere('black', null)).toBeNull();
    });
});

/*
 * Два окна с общим localStorage, как две вкладки админки (13.12.2026):
 * в одном уходят с «Чёрной» на «Кокетку», второе ещё на «Чёрной». Модель
 * провайдера: выбор в палитре и синхронизация по смене темы — ровно в том
 * порядке, как в provider/Theme.tsx.
 */
interface Store {
    theme: string;
    scheme: ColorScheme;
    saved: string | null;
}

interface Win {
    scheme: ColorScheme;
}

const apply = (
    store: Store,
    target: ColorScheme,
    reason: SchemeThemeReason,
): boolean => {
    const plan = planSchemeTheme({
        scheme: target,
        theme: store.theme,
        saved: store.saved,
        reason,
    });
    if (plan.save !== undefined) store.saved = plan.save;
    if (plan.clear) store.saved = null;
    if (plan.setTheme !== undefined && plan.setTheme !== store.theme) {
        store.theme = plan.setTheme;
        return true;
    }
    return false;
};

const select = (store: Store, win: Win, next: ColorScheme): void => {
    store.scheme = next; // схема — в хранилище до темы
    win.scheme = next;
    apply(store, next, 'select');
};

/** Синхронизация окна по смене темы; true — окно само сменило тему. */
const sync = (store: Store, win: Win): boolean => {
    const elsewhere = schemeChangedElsewhere(win.scheme, store.scheme);
    if (elsewhere) {
        win.scheme = elsewhere;
        return false;
    }
    return apply(store, win.scheme, 'sync');
};

describe('две вкладки не перетягивают тему по кругу', () => {
    it('уход с «Чёрной» в одной вкладке — обе на новой схеме в светлой теме', () => {
        const store: Store = { theme: 'dark', scheme: 'black', saved: 'light' };
        const first: Win = { scheme: 'black' };
        const second: Win = { scheme: 'black' };

        select(store, first, 'coqueta');

        let changes = 0;
        for (let step = 0; step < 10; step += 1) {
            const moved = sync(store, second) || sync(store, first);
            if (!moved) break;
            changes += 1;
        }

        expect(changes).toBe(0);
        expect(store.theme).toBe('light');
        expect(second.scheme).toBe('coqueta');
        expect(store.saved).toBeNull();
    });

    it('светлая тема в одной вкладке при «Чёрной», устаревшей в другой, — не возвращается в тёмную', () => {
        const store: Store = { theme: 'dark', scheme: 'coqueta', saved: null };
        const stale: Win = { scheme: 'black' };

        store.theme = 'light'; // переключатель солнце/луна в другой вкладке

        expect(sync(store, stale)).toBe(false);
        expect(store.theme).toBe('light');
        expect(stale.scheme).toBe('coqueta');
    });
});
