/**
 * The app only sends notifications from the phone itself. expo-notifications also asks Apple for push
 * messages from a server, which this app does not have, so that request is taken out of the build.
 */
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults['aps-environment'];
    return c;
  });
