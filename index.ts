import React from 'react';
import { registerRootComponent } from 'expo';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
// The safe-area provider gives every page the phone's insets (notch, home bar): src/ui/Frame.tsx (G6).
registerRootComponent(() => React.createElement(SafeAreaProvider, null, React.createElement(App)));
