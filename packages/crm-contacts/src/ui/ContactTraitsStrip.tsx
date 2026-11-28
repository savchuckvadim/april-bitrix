'use client';

import { GradientScale } from '@workspace/april-ui';
import type { ContactTraitField, CrmContact } from '../model';
import {
    currentOptionIndex,
    currentOptionName,
    shortFieldName,
    traitDirection,
    traitRamp,
} from '../lib/contact-trait-view.util';

export interface ContactTraitsStripProps {
    fields: ContactTraitField[];
    traits: CrmContact['traits'];
}

/** Подпись направления: тултип объясняет, почему хвост шкалы зелёный или красный. */
const DIRECTION_NOTE: Record<string, string | null> = {
    up: 'Чем правее, тем лучше',
    down: 'Чем правее, тем хуже',
    neutral: null,
};

/**
 * Миниатюра признаков: по тонкой полоске на каждый. Читают мельком: где контакт
 * слаб, где силён и что не заполнено (пустой трек видно сразу). Названия и
 * значения живут в тултипах.
 */
export const ContactTraitsStrip = ({ fields, traits }: ContactTraitsStripProps) => {
    if (!fields.length) return null;

    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            {fields.map(field => {
                const name = shortFieldName(field.name);
                const value = currentOptionName(field, traits);
                const note = DIRECTION_NOTE[traitDirection(field.code)];

                return (
                    <GradientScale
                        key={field.code}
                        className="min-w-0 py-0.5"
                        labels={field.options.map(option => option.name)}
                        currentIndex={currentOptionIndex(field, traits)}
                        ramp={traitRamp(field.code)}
                        title={name}
                        currentWord="сейчас"
                        note={note ? <p>{note}</p> : undefined}
                        ariaLabel={`${name}: ${value ?? 'не задано'}`}
                    />
                );
            })}
        </div>
    );
};
