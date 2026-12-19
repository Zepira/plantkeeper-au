import React from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { T } from './theme';

/*
 * The phone's frame (G6): keeps every page clear of the status bar, the notch and the home bar, and moves the page up
 * out of the keyboard's way so the field being typed in and its button stay in view. On the web the insets are zero.
 * `footer` (the tab bar) sits on the home-bar inset, in its own colour.
 */
export function Frame({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: T.paper }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>{children}</View>
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: footer ? T.card : T.paper }}>{footer}</SafeAreaView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
