// Dopo la build del sito: compila src/entry-server.jsx per Node (→ build-ssr/render.js, usato da server.js).
process.env.NODE_ENV = process.env.BABEL_ENV = "production";
require("dotenv").config();
const path = require("path");
const webpack = require("webpack");
const root = path.join(__dirname, "..");

webpack({
    mode: "production", target: "node", context: root, devtool: false,
    entry: "./src/entry-server.jsx",
    output: { path: path.join(root, "build-ssr"), filename: "render.js", library: { type: "commonjs2" }, clean: true },
    resolve: { extensions: [".js", ".jsx", ".json"], alias: { "@": path.join(root, "src") } },
    module: { rules: [
        { test: /\.(js|jsx)$/, include: path.join(root, "src"), loader: require.resolve("babel-loader"),
          options: { babelrc: false, configFile: false, presets: [[require.resolve("babel-preset-react-app"), { runtime: "automatic" }]] } },
        { test: /\.css$/, type: "asset/source" },
    ] },
    optimization: { minimize: false, splitChunks: false },
    plugins: [
        new webpack.DefinePlugin({ "process.env.REACT_APP_BACKEND_URL": JSON.stringify(process.env.REACT_APP_BACKEND_URL || "") }),
        new webpack.optimize.LimitChunkCountPlugin({ maxChunks: 1 }),
    ],
}, (err, stats) => {
    if (err || stats.hasErrors()) { console.error(err || stats.toString({ all: false, errors: true })); process.exit(1); }
    console.log("build-ssr/render.js generato (pagine leggibili anche senza JavaScript)");
});
