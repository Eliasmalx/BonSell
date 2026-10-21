module.exports = {
  preset: 'jest-expo',
  // Rendering screens is slow under coverage and full parallel runs; 5 s (the
  // default) timed out a few render-heavy tests on busy machines.
  testTimeout: 15000,
  setupFiles: ['<rootDir>/jest/setup.js'],
  transform: {
    '\\.svg$': '<rootDir>/jest/svg-transformer.js',
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
