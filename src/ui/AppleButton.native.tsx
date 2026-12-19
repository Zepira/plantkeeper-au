import React from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';

/*
 * Apple's own "Continue with Apple" button (Human Interface Guidelines: Sign in with Apple), on iPhone only. The sign-in
 * itself happens in the data layer (signInWithApple, ADR 0019); this is only the button Apple asks apps to show.
 */
export function AppleButton({ onPress }: { onPress: () => void }) {
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={999}
      style={{ width: '100%', height: 48 }}
      onPress={onPress}
    />
  );
}
