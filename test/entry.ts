/// <reference types="@fastly/js-compute" />
// The service for scripts/e2e.mjs alone: Viceroy calls every visitor 127.0.0.1, so this build takes the address from a
// header of the test's own.
import { handle } from '../src/service.ts';

addEventListener('fetch', (event) => {
    event.respondWith(handle(event.request, event.request.headers.get('x-test-address') ?? event.client.address));
});
