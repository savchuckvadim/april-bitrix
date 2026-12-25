import { ConnectionWizardRoute } from '@/modules/entities/portal/connection';

/** Мастер подключения портала: девять шагов, открытый — в `?step=`. */
export default function ConnectPortalRoutePage() {
    return <ConnectionWizardRoute />;
}
