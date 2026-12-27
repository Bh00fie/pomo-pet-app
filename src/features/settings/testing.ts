import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Whether Settings shows the buttons that hatch animals and give points without a session. They are for
 * trying the app: while developing, in Expo Go, and in the browser copy, which is behind a password.
 * A build for TestFlight or the App Store never has them.
 */
export const showsTestButtons = __DEV__ || Platform.OS === 'web' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
