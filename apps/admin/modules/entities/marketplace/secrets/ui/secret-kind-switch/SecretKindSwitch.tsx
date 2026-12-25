'use client';

import { MicroSegmented } from '@workspace/april-ui/fields';
import { SECRET_KIND_VIEW } from '../../consts/secret-kind.const';
import {
    SECRET_KINDS,
    isSecretKind,
    type SecretKind,
} from '../../lib/secret-kind';

interface SecretKindSwitchProps {
    value: SecretKind;
    onChange: (kind: SecretKind) => void;
}

const OPTIONS = SECRET_KINDS.map(kind => ({
    value: kind,
    label: SECRET_KIND_VIEW[kind].label,
}));

/** Чьи ключи показать: локальных приложений порталов или общие. */
export const SecretKindSwitch = ({ value, onChange }: SecretKindSwitchProps) => (
    <div className="space-y-2">
        <MicroSegmented
            ariaLabel="Вид ключей"
            options={OPTIONS}
            value={value}
            onChange={next => {
                if (isSecretKind(next)) onChange(next);
            }}
        />
        <p className="max-w-3xl text-sm text-muted-foreground">
            {SECRET_KIND_VIEW[value].hint}
        </p>
    </div>
);
