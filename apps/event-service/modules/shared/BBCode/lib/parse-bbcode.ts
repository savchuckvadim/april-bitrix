/** Разметка, которую Битрикс ставит в описания задач. */
export type BBTag = 'B' | 'I' | 'U' | 'S' | 'URL' | 'USER' | 'COLOR' | 'SIZE';

export interface BBElement {
    tag: BBTag;
    /** Что после «=»: адрес ссылки, цвет, номер сотрудника. */
    value: string;
    children: BBNode[];
}

export type BBNode = string | BBElement;

const TAG_PATTERN = /\[(\/?)(B|I|U|S|URL|USER|COLOR|SIZE)(?:=([^\]]*))?\]/gi;

const hasClosingTag = (text: string, tag: BBTag, from: number): boolean =>
    text.toUpperCase().indexOf(`[/${tag}]`, from) >= 0;

/**
 * Текст с разметкой → дерево. Непарный тег пропускаем: менеджеру он ничего не
 * скажет. Скобки, которые разметкой не являются, остаются текстом.
 */
export const parseBBCode = (text: string): BBNode[] => {
    const root: BBNode[] = [];
    const opened: BBElement[] = [];
    let position = 0;

    const add = (node: BBNode) => {
        if (node) (opened.at(-1)?.children ?? root).push(node);
    };

    for (const match of text.matchAll(TAG_PATTERN)) {
        const [raw, slash, name, value = ''] = match;
        const tag = name.toUpperCase() as BBTag;
        add(text.slice(position, match.index));
        position = match.index + raw.length;

        if (slash) {
            const index = opened.map(element => element.tag).lastIndexOf(tag);
            if (index >= 0) opened.length = index;
        } else if (hasClosingTag(text, tag, position)) {
            const element: BBElement = {
                tag,
                value: value.replace(/^["']|["']$/g, ''),
                children: [],
            };
            add(element);
            opened.push(element);
        }
    }
    add(text.slice(position));
    return root;
};

export const getPlainText = (nodes: BBNode[]): string =>
    nodes
        .map(node =>
            typeof node === 'string' ? node : getPlainText(node.children),
        )
        .join('');

/** Адрес ссылки: из тега или из её текста; не веб-адрес — ссылки нет. */
export const getLinkAddress = ({ value, children }: BBElement): string => {
    const address = (value || getPlainText(children)).trim();
    return /^https?:\/\//i.test(address) ? address : '';
};
