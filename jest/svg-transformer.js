// Jest stand-in for react-native-svg-transformer: each .svg becomes a View
// whose default testID is the file name, so tests can tell assets apart.
const path = require('path');

module.exports = {
  process(_source, filename) {
    const name = JSON.stringify(path.basename(filename, '.svg'));
    return {
      code: `
const React = require('react');
const { View } = require('react-native');
function SvgMock(props) {
  return React.createElement(View, { testID: ${name}, ...props });
}
module.exports = { __esModule: true, default: SvgMock };
`,
    };
  },
};
