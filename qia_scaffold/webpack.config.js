const path = require("path");

module.exports = {
  // The compiled TypeScript entry point.
  entry: "./build/index.js",
  // Inline source maps keep browser debugging connected to src/index.ts.
  devtool: 'inline-source-map',
  output: {
    path: path.resolve(__dirname, "public"),
    filename: "index.js",
  },
};
