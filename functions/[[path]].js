// Cloudflare Pages Function: every non-static request goes through the app router.
import { handle } from '../src/app.js';

export const onRequest = (context) => handle(context.request, context.env, (p) => context.waitUntil(p));
