/// <reference types="@fastly/js-compute" />
import { handle } from './service.ts';

addEventListener('fetch', (event) => event.respondWith(handle(event.request, event.client.address)));
