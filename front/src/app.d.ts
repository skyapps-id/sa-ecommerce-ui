// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { Customer } from '@sa-ecommerce/api';

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			/** The signed-in shopper, from the session cookie (hooks.server.ts). */
			customer: Customer | null;
			/** The API session token; never sent to the browser except in its httpOnly cookie. */
			sessionToken: string | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
