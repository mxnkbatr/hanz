// The app shares course, news and translation data with the website: files in
// ../src (data/, i18n/, lib/cms.ts) are imported directly, so the app always
// shows the same programmes, prices and copy as khanz.mn.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const siteSrc = path.resolve(projectRoot, "../src");

const config = getDefaultConfig(projectRoot);

config.watchFolders = [...(config.watchFolders ?? []), siteSrc];
// Packages always come from the app's own node_modules, never the website's.
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, "node_modules")];

module.exports = config;
