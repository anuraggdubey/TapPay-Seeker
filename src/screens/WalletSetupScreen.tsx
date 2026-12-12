import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  StatusBar,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useWallet } from '../context/WalletContext';
import DetailIcon from '../components/DetailIcon';
import BrandLogo from '../components/BrandLogo';
import PressableScale from '../components/PressableScale';
import WalletAccessSheet from '../components/WalletAccessSheet';
import { Sheet, ChoiceRow } from '../components/ReferenceUI';
import {
  localWalletInfo,
  forgetLocalWallet,
} from '../services/localWalletStore';
import { unlockLocalWallet } from '../services/wallet';
import { recoverWithPasskey } from '../services/passkeyRecovery';
import { WalletIcon, FingerprintIcon } from '../components/OnboardingIcons';
export default function WalletSetupScreen() {
  const insets = useSafeAreaInsets(),
    { connect } = useWallet(),
    navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [hasLocal, setHasLocal] = useState(false),
    [loading, setLoading] = useState(false),
    [importOpen, setImportOpen] = useState(false),
    [mode, setMode] = useState<'create' | 'import' | null>(null),
    [importKind, setImportKind] = useState<'phrase' | 'key'>('phrase');
  useEffect(() => {
    void localWalletInfo()
      .then(value => setHasLocal(!!value))
      .catch(() => setHasLocal(true));
  }, []);
  const run = async (action: () => Promise<unknown>) => {
    if (loading) return;
    setLoading(true);
    try {
      await action();
    } catch (e) {
      Alert.alert('Wallet access', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const another = () =>
    Alert.alert(
      'Use another wallet',
      'Back up your recovery phrase before removing this device wallet. Your transaction history is preserved.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove device wallet',
          style: 'destructive',
          onPress: () =>
            void run(async () => {
              await forgetLocalWallet();
              setHasLocal(false);
            }),
        },
      ],
    );
  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" />
      <View pointerEvents="none" style={s.rings}>
        <Svg width="100%" height="100%" viewBox="0 0 400 600">
          {[75, 140, 205, 270].map(r => (
            <Circle
              key={r}
              cx="405"
              cy="170"
              r={r}
              stroke="#202327"
              strokeWidth="1"
              fill="none"
            />
          ))}
        </Svg>
      </View>
      <ScrollView
        bounces={false}
        contentContainerStyle={[
          s.content,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 22 },
        ]}
      >
        <BrandLogo size={30} showWordmark color="#FFF" />
        <View style={{ flexGrow: 1, minHeight: 150 }} />
        <Text style={s.headline}>Tap. Pay.{'\n'}Onchain.</Text>
        <Text style={s.subtitle}>
          Crypto and local payments, with a simple tap.
        </Text>
        <View style={{ gap: 12, marginTop: 42 }}>
          <PressableScale
            disabled={loading}
            onPress={() =>
              hasLocal ? void run(unlockLocalWallet) : setMode('create')
            }
            contentStyle={[s.button, { backgroundColor: '#FFF' }]}
          >
            <Text style={[s.buttonText, { color: '#0D0F11' }]}>
              {hasLocal ? 'Unlock TapPay' : 'Create with TapPay'} →
            </Text>
            {loading && <ActivityIndicator color="#0D0F11" />}
          </PressableScale>
          <PressableScale
            disabled={loading}
            onPress={() => (hasLocal ? another() : setImportOpen(true))}
            contentStyle={s.button}
          >
            <WalletIcon size={22} color="#FFF" />
            <Text style={s.buttonText}>
              {hasLocal ? 'Use another wallet' : 'Import Wallet'}
            </Text>
          </PressableScale>
          <PressableScale
            disabled={loading}
            onPress={() =>
              void run(hasLocal ? unlockLocalWallet : recoverWithPasskey)
            }
            contentStyle={s.button}
          >
            <FingerprintIcon size={24} color="#FFF" />
            <Text style={s.buttonText}>Use Biometrics</Text>
          </PressableScale>
        </View>
        <Text style={s.legal}>
          By continuing, you agree to TapPay’s{' '}
          <Text
            accessibilityRole="link"
            onPress={() => navigation.navigate('AppInfo', { page: 'terms' })}
          >
            Terms of Service
          </Text>{' '}
          and{' '}
          <Text
            accessibilityRole="link"
            onPress={() => navigation.navigate('AppInfo', { page: 'privacy' })}
          >
            Privacy Policy
          </Text>
          .
        </Text>
      </ScrollView>
      <Sheet
        dark
        visible={importOpen}
        title="Import Wallet"
        onClose={() => setImportOpen(false)}
      >
        <ChoiceRow
          dark
          title="Import with Secret Passphrase"
          subtitle="12 or 24-word recovery phrase"
          icon={<DetailIcon name="phrase" color="#FFF" />}
          onPress={() => {
            setImportOpen(false);
            setImportKind('phrase');
            setMode('import');
          }}
        />
        <ChoiceRow
          dark
          title="Import with Private Key"
          subtitle="Paste your Solana private key"
          icon={<DetailIcon name="key" color="#FFF" />}
          onPress={() => {
            setImportOpen(false);
            setImportKind('key');
            setMode('import');
          }}
        />
        <ChoiceRow
          dark
          title="Import External Wallet"
          subtitle="Connect Phantom or another wallet"
          icon={<DetailIcon name="plug" color="#FFF" />}
          onPress={() => {
            setImportOpen(false);
            void run(connect);
          }}
        />
      </Sheet>
      <WalletAccessSheet
        key={`${mode}-${importKind}`}
        mode={mode}
        importKind={importKind}
        onClose={() => setMode(null)}
      />
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#090B0D' },
  rings: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '100%',
    height: '65%',
  },
  content: { flexGrow: 1, paddingHorizontal: 24 },
  headline: {
    fontSize: 56,
    lineHeight: 59,
    fontWeight: '700',
    letterSpacing: -2.2,
    color: '#FFF',
  },
  subtitle: { fontSize: 16, lineHeight: 23, color: '#8B9099', marginTop: 24 },
  button: {
    minHeight: 56,
    borderRadius: 32,
    backgroundColor: '#141619',
    borderWidth: 1,
    borderColor: '#292C32',
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  buttonText: { fontSize: 17, fontWeight: '600', color: '#FFF' },
  legal: {
    fontSize: 12,
    lineHeight: 18,
    color: '#767C85',
    textAlign: 'center',
    marginTop: 22,
  },
  importGlyph: { fontSize: 25, color: '#FFF' },
});
