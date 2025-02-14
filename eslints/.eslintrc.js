module.exports = {
    parser: '@typescript-eslint/parser',
    extends: [
      'airbnb',
      'airbnb-typescript',
      'plugin:@typescript-eslint/recommended',
      'plugin:import/typescript',
    ],
    plugins: ['@typescript-eslint'],
    parserOptions: {
      project: './tsconfig.json',
    },
    rules: {
      // Aquí puedes sobrescribir o añadir reglas específicas según tus necesidades
    },
  };