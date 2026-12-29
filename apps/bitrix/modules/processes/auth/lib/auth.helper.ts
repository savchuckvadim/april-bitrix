import { apiAuth } from '@/modules/shared/api';

export class AuthHelper {
    async me() {
        return apiAuth.authMe();
    }
}
