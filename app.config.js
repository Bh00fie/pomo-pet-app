// Everything is in app.json. This adds the one thing that differs per website: the folder the web
// version is in. `npm run web:pack` sets it.
module.exports = ({ config }) => (process.env.WEB_BASE ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE } } : config);
