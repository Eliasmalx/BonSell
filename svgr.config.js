// SVGR/SVGO config for react-native-svg-transformer (replaces its default
// svgoConfig, so the default overrides are repeated here unchanged).
//
// prefixIds: SVGO shortens ids (e.g. every clipPath becomes "a"). On web all
// inline SVGs share one id namespace, so the header logo's clipPath was
// clipping the brand mark. Prefixing ids with the file name keeps them unique.
module.exports = {
  svgoConfig: {
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            inlineStyles: { onlyMatchedOnce: false },
            removeViewBox: false,
            removeUnknownsAndDefaults: false,
            // Never touch brand colors.
            convertColors: false,
          },
        },
      },
      'prefixIds',
    ],
  },
};
