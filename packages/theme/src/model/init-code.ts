/*
 * Код инлайн-скрипта до гидратации (паттерн next-themes): читает сохранённые
 * theme / color-scheme / ui-scale / ui-glass и сразу ставит на <html> класс
 * темы и схемы, data-scale, data-glass и data-атрибуты черт схемы.
 *
 * Зачем: тема живёт в localStorage, а сервер его не видит и рендерит страницу
 * нейтральной. Без этого скрипта первый кадр приходит светлым, и лишь после
 * гидратации (next-themes → AprilThemeProvider, а это ещё пара коммитов React)
 * страница перекрашивается — заметный «прыжок» темы, масштаба, стекла и
 * рамок. Скрипт синхронный: выполняется при разборе HTML, до первой
 * отрисовки, и ждать ему нечего — localStorage читается синхронно.
 *
 * Разбор темы обязан совпадать со splitTheme в provider/Theme.tsx: составная
 * тема `<схема>-<light|dark>` задаёт и схему, и режим, при этом собственный
 * выбор пользователя в `color-scheme` имеет приоритет над схемой из имени темы.
 * Наивное `scheme + '-' + theme` давало мусор вида `default-air-dark`, под
 * который нет ни одного правила CSS.
 *
 * Дефолт масштаба обязан совпадать с AprilThemeProvider (DEFAULT_UI_SCALE),
 * правило fontBoost — с resolveEffectiveScale: данные для обоих берутся из
 * одних реестров и вписываются в скрипт JSON-ом.
 *
 * Режим схемы с одним режимом (scheme-modes.ts) подменяется здесь же: иначе
 * до гидратации «Чёрная» в светлом режиме получила бы класс black-light, под
 * который нет токенов. И наоборот: тема, запомненная до «Чёрной»/«Социопата»
 * (theme-memory.ts), на схеме без своего режима ставится сразу.
 *
 * ui-glass пишем только при явном выборе ('on'|'off'). Отсутствие атрибута —
 * это режим «как решит система»: CSS сам учтёт prefers-reduced-transparency
 * (см. tokens/effects.css).
 *
 * Код — ES5: скрипт уходит в браузер как есть, без транспиляции.
 */
import { ColorSchemes, UIScales } from './color-schemes';
import {
    DEFAULT_UI_SCALE,
    UI_SCALE_EXPLICIT_STORAGE_KEY,
    UI_SCALE_STORAGE_KEY,
} from './effective-scale';
import { forcedSchemeModes, preferredSchemeMode } from './scheme-modes';
import { COLOR_SCHEME_STORAGE_KEY } from './scheme-sync';
import { THEME_BEFORE_SCHEME_STORAGE_KEY } from './theme-memory';
import { THEME_TRAITS, themeTraitDataset } from './theme-traits';

/** dataset черт по схемам — только у схем, где он не пустой. */
const traitDatasetByScheme = (): Record<string, Record<string, string>> => {
    const result: Record<string, Record<string, string>> = {};
    ColorSchemes.forEach(scheme => {
        const dataset = themeTraitDataset(THEME_TRAITS[scheme]);
        if (Object.keys(dataset).length) result[scheme] = dataset;
    });
    return result;
};

/** Схемы со своим режимом: на них запомненную тему не возвращаем. */
const ownModeSchemes = (): string[] =>
    ColorSchemes.filter(scheme => preferredSchemeMode(scheme) !== null);

const fontBoostSchemes = (): string[] =>
    ColorSchemes.filter(scheme => THEME_TRAITS[scheme].fontBoost);

export const buildThemeInitCode = (
    defaultTheme: string,
    glass?: 'off',
): string => `(function(){try{
var d=document.documentElement;
var schemes=${JSON.stringify([...ColorSchemes])};
var scale=localStorage.getItem(${JSON.stringify(UI_SCALE_STORAGE_KEY)})||${JSON.stringify(DEFAULT_UI_SCALE)};
d.dataset.scale=scale;

var t=localStorage.getItem('theme')||${JSON.stringify(defaultTheme)};
var s=localStorage.getItem(${JSON.stringify(COLOR_SCHEME_STORAGE_KEY)});

/* схема без своего режима, а тема запомнена до «Чёрной»/«Социопата» —
   первый кадр рисуем возвращённой темой (её же вернёт провайдер) */
var before=localStorage.getItem(${JSON.stringify(THEME_BEFORE_SCHEME_STORAGE_KEY)});
if(before&&s&&${JSON.stringify(ownModeSchemes())}.indexOf(s)===-1){t=before;}
if(t==='system'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}

var mode=t;
var composite=false;
var i=t.lastIndexOf('-');
if(i>0){
var prefix=t.slice(0,i),suffix=t.slice(i+1);
if((suffix==='light'||suffix==='dark')&&schemes.indexOf(prefix)!==-1){mode=suffix;composite=true;if(!s){s=prefix;}}
}
mode=mode==='dark'?'dark':'light';
if(schemes.indexOf(s)===-1){s='default';}

/* схема с одним режимом (black — только тёмная) возвращает себе свой режим —
   и в классе схемы, и в классе темы (.dark нужен Tailwind-варианту dark:) */
var forced=${JSON.stringify(forcedSchemeModes(ColorSchemes))}[s];
if(forced&&forced!==mode){mode=forced;t=composite?t.slice(0,i)+'-'+forced:forced;}

/* класс самой темы — его же поставит next-themes с attribute="class" */
d.classList.add(t);
d.classList.add(s+'-'+mode);
d.style.colorScheme=mode;

/* черты схемы: data-flat, data-no-accent-edge, … (см. theme-traits.ts) */
var traits=${JSON.stringify(traitDatasetByScheme())}[s]||{};
for(var k in traits){if(Object.prototype.hasOwnProperty.call(traits,k)){d.dataset[k]=traits[k];}}

/* fontBoost: на ступень крупнее, пока масштаб не выбран руками */
var scales=${JSON.stringify([...UIScales])};
if(${JSON.stringify(fontBoostSchemes())}.indexOf(s)!==-1&&localStorage.getItem(${JSON.stringify(UI_SCALE_EXPLICIT_STORAGE_KEY)})!=='1'){
var si=scales.indexOf(scale);
if(si>=0&&si<scales.length-1){d.dataset.scale=scales[si+1];}
}

var g=${glass ? JSON.stringify(glass) : "localStorage.getItem('ui-glass')"};
if(g==='on'||g==='off'){d.dataset.glass=g;}
}catch(e){}})();`;
