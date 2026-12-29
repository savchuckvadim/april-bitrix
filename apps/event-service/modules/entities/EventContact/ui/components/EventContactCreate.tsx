import { FC } from 'react';
import {
    AButton,
    AInput,
    AModal,
    EVCard,
    PreloaderCard,
} from '@workspace/april-ui';
import { useContactCreate } from '../../lib/use-contact-create';
import {
    EV_CONTACT_PROP,
    EV_CONTACT_TYPE,
} from '../../type/event-contact-type';

interface EventContactCreateProps {
    type: EV_CONTACT_TYPE;
    isActive?: boolean;
}

const FIELDS = [
    { prop: EV_CONTACT_PROP.NAME, label: 'ФИО контактного лица' },
    { prop: EV_CONTACT_PROP.POST, label: 'Должность контактного лица' },
    { prop: EV_CONTACT_PROP.PHONE, label: 'Телефон контактного лица' },
    { prop: EV_CONTACT_PROP.EMAIL, label: 'E-mail контактного лица' },
] as const;

export const EventContactCreate: FC<EventContactCreateProps> = ({
    type,
    isActive,
}) => {
    const {
        contact,
        errors,
        saveError,
        isSaving,
        changeProp,
        clearError,
        save,
        cancel,
    } = useContactCreate(type);

    const target =
        type === EV_CONTACT_TYPE.PLAN
            ? 'с кем планируются переговоры'
            : 'с кем велись переговоры';

    return (
        <AModal isActive={isActive} color="grey" cancel={cancel}>
            {isSaving ? (
                <PreloaderCard />
            ) : (
                <EVCard
                    title={`Создание контакта - ${target}`}
                    width={2}
                    size="small"
                >
                    {FIELDS.map(({ prop, label }) => (
                        <AInput
                            key={prop}
                            label={label}
                            value={contact[prop]}
                            errorMessage={errors[prop]}
                            nameForHandler={prop}
                            handleChange={changeProp}
                            handleOnFocus={clearError}
                        />
                    ))}
                    {saveError && (
                        <p
                            role="alert"
                            className="mt-2 text-sm text-destructive"
                        >
                            {saveError}
                        </p>
                    )}
                    <div className="mt-3 flex items-center justify-end gap-2">
                        <AButton
                            title="сохранить"
                            align="center"
                            color="blue"
                            size="medium"
                            clickHendler={save}
                        />
                        <AButton
                            title="отмена"
                            align="center"
                            color="grey"
                            size="medium"
                            clickHendler={cancel}
                        />
                    </div>
                </EVCard>
            )}
        </AModal>
    );
};
