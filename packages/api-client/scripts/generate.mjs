import { readFile, writeFile } from 'node:fs/promises';
import openapiTS, { astToString } from 'openapi-typescript';
import { parse } from 'yaml';

const source = new URL('../../../Rhythm_Biome_Codex_Planning_Pack_v0.4/18_OPENAPI.yaml', import.meta.url);
const spec = parse(await readFile(source, 'utf8'));
const implementedPaths = [
  '/v1/me/addresses', '/v1/me/addresses/{id}',
  '/v1/me', '/v1/me/bootstrap', '/v1/me/consents', '/v1/me/logs/{local_date}', '/v1/me/progress',
  '/v1/catalog/tests', '/v1/catalog/tests/{id}', '/v1/catalog/products', '/v1/catalog/products/{slug}',
  '/v1/orders', '/v1/orders/{id}', '/v1/orders/{id}/test-payment',
  '/v1/serviceability/check', '/v1/carts/{id}/quote',
  '/v1/carts', '/v1/carts/{id}', '/v1/carts/{id}/items/{line_id}',
  '/v1/app/layouts/catalogue-visibility', '/v1/admin/content/layouts/catalogue-visibility',
  '/v1/admin/access', '/v1/admin/staff', '/v1/admin/gateway',
  '/v1/admin/catalogue/{kind}',
  '/v1/admin/catalogue/{kind}/{id}/copy',
  '/v1/admin/catalogue/{kind}/{id}/stock',
  '/v1/admin/catalogue/kits/{id}/shipping-weight',
  '/v1/admin/catalogue/products/{id}/shipping-weights',
  '/v1/admin/catalogue/products/{id}/skus/{sku}/shipping-weight',
  '/v1/admin/catalogue/{group}/{id}/cover', '/v1/admin/catalogue/{group}/{id}/cover/preview',
  '/v1/catalog/media/{id}',
  '/v1/admin/catalogue/{kind}/{id}/publication',
];
const schemas = {};

function collect(node) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.$ref === 'string') {
    const name = node.$ref.match(/^#\/components\/schemas\/([^/]+)$/)?.[1];
    if (!name || !spec.components.schemas[name]) throw new Error(`Unresolved contract reference: ${node.$ref}`);
    if (name in schemas) return;
    schemas[name] = spec.components.schemas[name];
    collect(schemas[name]);
    return;
  }
  for (const child of Object.values(node)) collect(child);
}

const paths = Object.fromEntries(implementedPaths.map(path => {
  if (!spec.paths[path]) throw new Error(`Missing path: ${path}`);
  return [path, spec.paths[path]];
}));
collect(paths);
const output = new URL('../src/schema.ts', import.meta.url);
const result = '// Generated from the OpenAPI contract. Run npm run contract:generate -w @rb/api-client.\n' +
  astToString(await openapiTS({ openapi: spec.openapi, info: spec.info, paths, components: { schemas } }));
if (process.argv.includes('--check')) {
  if (result !== await readFile(output, 'utf8')) throw new Error('Generated client types are stale.');
} else {
  await writeFile(output, result);
}
