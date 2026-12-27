import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
// Offline Node-only harness: preserve Vite's extensionless TS and JSON import behavior.
registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context); }
    catch (error) {
      if (error?.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) return next(specifier + '.ts', context);
      throw error;
    }
  },
  load(url, context, next) {
    if (url === new URL('../src/pages/products/walkthroughs.json', import.meta.url).href) {
      const json = JSON.stringify(JSON.parse(readFileSync(new URL(url), 'utf8')));
      return { format: 'module', shortCircuit: true, source: `export default ${json};` };
    }
    return next(url, context);
  },
});
