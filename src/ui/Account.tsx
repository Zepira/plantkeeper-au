import React, { useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { CloudCheck, EnvelopeSimple, GoogleLogo, SignOut, UserCircle, X } from 'phosphor-react-native';
import { appleSignInOffered, emailLinkOffered, firebaseReady, sendEmailLink, signInWithApple, signInWithGoogle, signOut, useUser } from '../data/backend';
import { AppleButton } from './AppleButton';
import { F, T, go, goText, quiet, quietText, text } from './theme';

/* The account pill: "Sign in to save" when signed out, the person's name with a saved tick when signed in. */
/** `compact` shows the icon only (narrow headers). */
export function Account({ saving, compact }: { saving?: 'saved' | 'saving' | 'error' | null; compact?: boolean }) {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  if (!firebaseReady) return null;
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={[quiet, { backgroundColor: T.white, minHeight: 44, paddingHorizontal: compact ? 12 : 16 }]} accessibilityLabel={user ? 'Account' : 'Sign in to save your garden'}>
        {user ? <CloudCheck size={18} color={saving === 'error' ? T.red : T.green} weight={saving === 'saving' ? 'regular' : 'fill'} /> : <UserCircle size={20} color={T.ink} />}
        {!compact && (
          <Text style={[quietText, { fontSize: 15 }]} numberOfLines={1}>
            {user ? (saving === 'saving' ? 'Saving…' : saving === 'error' ? 'Not saved' : 'Saved') : 'Sign in to save'}
          </Text>
        )}
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: T.scrim, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <Pressable onPress={() => undefined} style={{ width: '100%', maxWidth: 420, backgroundColor: T.white, borderRadius: 28, padding: 28, gap: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={text.serif}>{user ? 'Your account' : 'Save your garden'}</Text>
              <Pressable onPress={() => setOpen(false)} accessibilityLabel="Close" style={{ padding: 6 }}><X size={20} color={T.ink2} /></Pressable>
            </View>
            {user ? <SignedIn email={user.email || user.displayName || 'Signed in'} onDone={() => setOpen(false)} /> : <SignIn />}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function SignedIn({ email, onDone }: { email: string; onDone: () => void }) {
  return (
    <>
      <Text style={text.body}>Signed in as <Text style={text.strong}>{email}</Text>. Your garden saves automatically and is there when you sign in on another device.</Text>
      <Pressable onPress={() => { signOut(); onDone(); }} style={quiet}><SignOut size={18} color={T.ink} /><Text style={quietText}>Sign out</Text></Pressable>
    </>
  );
}

/** The sign-in form: Google, or an emailed link. Used in the account sheet and on the first screen. */
export function SignIn({ intro }: { intro?: string }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const fail = (e: unknown) => { setState('error'); setError(e instanceof Error ? e.message.replace(/^Firebase: /, '') : 'Something went wrong.'); };
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  return (
    <>
      <Text style={text.muted}>{intro ?? 'Sign in to keep your plan and pick it up on any device.'}</Text>
      {/* On iPhone, Apple first and at least as prominent as Google (App Review 4.8, ADR 0019). */}
      {appleSignInOffered && <AppleButton onPress={() => { signInWithApple().catch(fail); }} />}
      <Pressable onPress={() => signInWithGoogle().catch(fail)} style={[quiet, { backgroundColor: T.tile }]}>
        <GoogleLogo size={18} color={T.ink} weight="bold" /><Text style={quietText}>Continue with Google</Text>
      </Pressable>
      {emailLinkOffered && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: T.hair }} /><Text style={text.small}>or</Text><View style={{ flex: 1, height: 1, backgroundColor: T.hair }} />
      </View>}
      {!emailLinkOffered ? null : state === 'sent' ? (
        <Text style={text.body}>Check <Text style={text.strong}>{email.trim()}</Text> for a sign-in link. Open it on this device to finish.</Text>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: T.hair2, borderRadius: 999, paddingHorizontal: 16, minHeight: 48 }}>
            <EnvelopeSimple size={18} color={T.ink2} />
            <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={T.placeholder} inputMode="email" autoCapitalize="none" autoComplete="email" accessibilityLabel="Email address"
              style={{ flex: 1, fontFamily: F.sans, fontSize: 16, color: T.ink, outlineStyle: 'none' } as any} />
          </View>
          <Pressable disabled={!valid || state === 'sending'} onPress={() => { setState('sending'); sendEmailLink(email.trim()).then(() => setState('sent'), fail); }} style={[go, { opacity: valid ? 1 : 0.4 }]}>
            <Text style={goText}>{state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}</Text>
          </Pressable>
        </>
      )}
      {state === 'error' && <Text style={[text.small, { color: T.red }]}>{error}</Text>}
    </>
  );
}
