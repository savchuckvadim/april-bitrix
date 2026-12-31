import type { RootState } from '@/modules/app/model/store';

/** Сколько переключение периода ждёт записи открытого. */
const WAIT_MS = 10_000;
const POLL_MS = 100;

/** Поле документа, файл или сборка открытого периода ещё пишутся. */
const isWriting = ({ supplyReport, contractDocument, snapshot, serviceOffer }: RootState): boolean =>
    supplyReport.saving.length > 0 ||
    contractDocument.savingField !== null ||
    snapshot.saveStatus === 'saving' ||
    // элемент следующего периода только что создан: введённое до него дописывается следом
    (serviceOffer.mode === 'smart' && serviceOffer.smartId !== null && Object.keys(serviceOffer.pending).length > 0);

/**
 * Дождаться записей открытого периода: сбой, пришедший после переключения,
 * остался бы незамеченным, экрана с этим полем уже нет, а уход окна в сделку
 * оборвал бы саму запись. false — не дождались.
 */
export const settlePeriodWrites = async (getState: () => RootState): Promise<boolean> => {
    const deadline = Date.now() + WAIT_MS;
    while (isWriting(getState())) {
        if (Date.now() >= deadline) return false;
        await new Promise(resolve => setTimeout(resolve, POLL_MS));
    }
    return true;
};
