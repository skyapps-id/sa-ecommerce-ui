import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { createApi } from '@sa-ecommerce/api';

export { ApiError, errorMessage, fieldErrors } from '@sa-ecommerce/api';

// TODO: pass getToken once the admin auth module lands.
export const api = createApi({ baseUrl: PUBLIC_API_BASE_URL });
