// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

/**
 * Arxitektura chegaralari (frontend TZ 5.2):
 *   features/* → core, shared;  shared → core (faqat tiplar/konfiguratsiya);  core ↛ features, shared
 *   features/a ↛ features/b — rol panellari bir-biriga bog'lanmaydi.
 */
const noFeatures = {
  group: ['**/features/**', '@features/*'],
  message: 'core/shared features’ga bog‘lanmaydi (frontend TZ 5.2).',
};
const otherFeature = (self) => ({
  regex: `^(\.\./)+(?!${self}/)(admin|owner|player|auth)/`,
  message: 'Bir rol paneli boshqasini import qilmaydi: umumiy narsa shared/ yoki core/ ga.',
});
const deepRelative = {
  regex: '^(\.\./){3,}',
  message: 'Uzoq nisbiy import o‘rniga @core/… yoki @shared/… ishlating.',
};

module.exports = defineConfig([
  { ignores: ['src/app/core/api/schema.d.ts', 'dist/**', '.angular/**'] },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
    },
  },
  {
    files: ['src/app/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [noFeatures, { group: ['**/shared/**', '@shared/*'], message: 'core shared’ga bog‘lanmaydi.' }] },
      ],
    },
  },
  {
    files: ['src/app/shared/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noFeatures, deepRelative] }] },
  },
  ...['admin', 'owner', 'player', 'auth'].map((f) => ({
    files: [`src/app/features/${f}/**/*.ts`],
    rules: { 'no-restricted-imports': ['error', { patterns: [otherFeature(f), deepRelative] }] },
  })),
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
    },
  },
]);
