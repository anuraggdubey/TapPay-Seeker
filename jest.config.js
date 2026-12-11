module.exports = {
  preset: '@react-native/jest-preset',
  testEnvironmentOptions: {customExportConditions: ['node', 'require']},
  setupFiles: ['./jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/test/', '<rootDir>/tests/', '<rootDir>/.scratchpad/', '<rootDir>/supabase/'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|@react-native-async-storage|react-native-url-polyfill|react-native-svg|@supabase/supabase-js|@noble/hashes|@noble/ciphers|@noble/curves|@scure/base|@scure/bip39)/)',
  ],
};
