const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // إعدادات مبسطة مناسبة لكود الطلبة:
    // - الأخطاء المتجاهلة في catch مش مشكلة
    // - استدعاء Date في الشاشات مسموح (الكود تعليمي بسيط)
    rules: {
      'no-unused-vars': ['warn', { caughtErrors: 'none', argsIgnorePattern: '^_' }],
      'react-hooks/purity': 'off',
    },
    settings: {
      'import-x/resolver': {
        node: { extensions: ['.js', '.jsx', '.ts', '.tsx'] },
      },
      'import/resolver': {
        node: { extensions: ['.d.ts', '.js', '.jsx', '.ts', '.tsx'] },
      },
    },
    ignores: ['dist/*', 'node_modules/*'],
  },
]);
