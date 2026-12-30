import { CreateBitrixAppWithTokenDto, getBitrixSetupAppUiInstall } from '@workspace/nest-api';

export const setupBitrixApp = async (data: CreateBitrixAppWithTokenDto) => {
    const api = getBitrixSetupAppUiInstall();
    const result = await api.bitrixAppInstallSalesManagerInstall(data);
    return result;
};
