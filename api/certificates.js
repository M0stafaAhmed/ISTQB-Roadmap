import {createRegistryHandler} from '../src/server/registry.mjs';
import {blobRegistry} from '../src/server/blob-registry.mjs';
// Use stable assigned domains; never derive QR targets from client input.
const production=process.env.VERCEL_ENV==='production';
const origin=production?'https://istqb-roadmap.vercel.app':'https://istqb-roadmap-git-development-m0stafaahmed.vercel.app';
const environment=production?'production':'preview';
const path=production?'certs.json':'preview/certs.json';
const handle=createRegistryHandler({store:blobRegistry(path),origin,environment,adminKey:process.env.TESTCRAFT_ADMIN_KEY});

export const GET = request => handle(request);
export const POST = request => handle(request);
