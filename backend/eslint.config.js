import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default [
  { ignores: ['src/db/migrations'] },
  js.configs.recommended,
  { languageOptions: { globals: globals.node } },
  prettier,
];
