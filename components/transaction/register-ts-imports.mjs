// Test helper. The app imports its own modules without a file extension (the bundler resolves them); Node's native
// TypeScript support needs the extension. This hook adds ".ts" when a relative import cannot be found without it.
// Run: node --import ./components/transaction/register-ts-imports.mjs --test components/transaction/*.test.ts
import { register } from 'node:module';

const hooks = `
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (error && error.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) {
      return nextResolve(specifier + '.ts', context);
    }
    throw error;
  }
}
`;

register(`data:text/javascript,${encodeURIComponent(hooks)}`);
