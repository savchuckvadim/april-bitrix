import { FC, Fragment } from 'react';
import {
    getLinkAddress,
    parseBBCode,
    type BBElement,
    type BBNode,
} from '../lib/parse-bbcode';

const BBCodeElement: FC<{ element: BBElement }> = ({ element }) => {
    const { tag, value, children } = element;
    const content = <BBCodeNodes nodes={children} />;

    switch (tag) {
        case 'B':
            return <strong>{content}</strong>;
        case 'I':
            return <em>{content}</em>;
        case 'U':
            return <u>{content}</u>;
        case 'S':
            return <s>{content}</s>;
        case 'COLOR':
            return <span style={{ color: value }}>{content}</span>;
        case 'USER':
            return (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {content}
                </span>
            );
        case 'URL': {
            const address = getLinkAddress(element);
            if (!address) return content;
            return (
                <a
                    href={address}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline underline-offset-2"
                >
                    {content}
                </a>
            );
        }
        // Размер шрифта у формы свой.
        case 'SIZE':
            return content;
    }
};

const BBCodeNodes: FC<{ nodes: BBNode[] }> = ({ nodes }) =>
    nodes.map((node, index) => (
        // Разобранный текст не переставляется, номер по порядку — его ключ.
        <Fragment key={index}>
            {typeof node === 'string' ? node : <BBCodeElement element={node} />}
        </Fragment>
    ));

/** Описание задачи Битрикса с его разметкой. */
export const BBCodeRenderer: FC<{ text: string }> = ({ text }) => (
    <div className="whitespace-pre-line">
        <BBCodeNodes nodes={parseBBCode(text)} />
    </div>
);
