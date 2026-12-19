/*
 * Sign in with Apple is on the iPhone app only (ADR 0019); Metro picks AppleButton.native.tsx there. The web, the tests and
 * the typecheck use this file, which shows nothing.
 */
export function AppleButton(_props: { onPress: () => void }) {
  return null;
}
