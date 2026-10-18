module.exports = {
  preset: 'jest-expo',
  transform: {
    '\\.svg$': '<rootDir>/jest/svg-transformer.js',
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
