import React, {useMemo, useState, useEffect} from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useWallet} from '../context/WalletContext';
import {useTheme} from '../context/ThemeContext';
import type {AppColors} from '../theme';
import PressableScale from '../components/PressableScale';
import {
  ArrowRightIcon,
  ContactlessMark,
  UserKeyIcon,
  WalletIcon,
} from '../components/OnboardingIcons';
import {triggerHaptic} from '../utils/haptics';
import WalletAccessSheet from '../components/WalletAccessSheet';
import {localWalletInfo, forgetLocalWallet} from '../services/localWalletStore';
import {unlockLocalWallet} from '../services/wallet';
import {recoverWithPasskey} from '../services/passkeyRecovery';
const HERO_DARK = require('../assets/onboarding-hero-dark.jpg');
const HERO_LIGHT = require('../assets/onboarding-hero-light.jpg');
const HERO_ASPECT_W = 1080,
  HERO_ASPECT_H = 1180;
export default function WalletSetupScreen() {
  const insets = useSafeAreaInsets(),
    {width} = useWindowDimensions();
  const {connect} = useWallet(),
    {colors, isDark} = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [loading, setLoading] = useState(false);
  const [accessMode, setAccessMode] = useState<'create' | 'import' | null>(
      null
    ),
    [hasLocal, setHasLocal] = useState(false);
  useEffect(() => {
    void localWalletInfo()
      .then(value => setHasLocal(!!value))
      .catch(() => setHasLocal(true));
  }, []);
  const authenticate = async (action: () => Promise<unknown>) => {
    if (loading) return;
    setLoading(true);
    try {
      await action();
    } catch (error) {
      Alert.alert('Wallet access', (error as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleConnect = async () => {
    if (loading) return;
    triggerHaptic.impactMedium();
    setLoading(true);
    try {
      await connect();
    } catch (error) {
      Alert.alert('Wallet connection', (error as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const heroHeight = Math.round((width * HERO_ASPECT_H) / HERO_ASPECT_W);
  // The artwork starts under the logo row, like a poster.
  const heroTop = insets.top + 44;
  const ink = isDark ? '#FFFFFF' : colors.text;
  const primaryInk = isDark ? '#0B0B0D' : '#FFFFFF';
  return (
    <View style={[styles.welcomeRoot, {backgroundColor: colors.background}]}>
      <View
        pointerEvents="none"
        style={[styles.welcomeHero, {top: heroTop, height: heroHeight}]}
      >
        <Image
          source={isDark ? HERO_DARK : HERO_LIGHT}
          style={styles.welcomeHeroImage}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <Svg
          style={styles.welcomeHeroFade}
          width="100%"
          height="100%"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="heroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.background} stopOpacity={1} />
              <Stop
                offset="0.14"
                stopColor={colors.background}
                stopOpacity={0}
              />
              <Stop
                offset="0.55"
                stopColor={colors.background}
                stopOpacity={0}
              />
              <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroFade)" />
        </Svg>
      </View>
      <ScrollView
        style={styles.welcomeScroll}
        contentContainerStyle={[
          styles.welcomeContent,
          {paddingTop: insets.top + 18, paddingBottom: insets.bottom + 20},
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View
          style={styles.welcomeBrand}
          accessibilityRole="header"
          accessibilityLabel="TapPay"
        >
          <ContactlessMark size={24} color={ink} />
          <Text style={[styles.welcomeBrandText, {color: ink}]}>TapPay</Text>
        </View>

        <View style={[styles.welcomeSpacer, {minHeight: heroHeight * 0.68}]} />

        <Text
          style={[styles.welcomeHeadline, {color: ink}]}
          accessibilityRole="header"
        >
          Tap. Pay.{'\n'}Onchain.
        </Text>
        <Text style={[styles.welcomeSub, {color: colors.textMuted}]}>
          Crypto and local payments,{'\n'}with a simple tap.
        </Text>

        <View style={styles.welcomeCta}>
          <PressableScale
            style={[
              styles.welcomeButton,
              isDark ? styles.welcomePrimaryDark : styles.welcomePrimaryLight,
            ]}
            contentStyle={styles.welcomeButtonInner}
            onPress={() =>
              hasLocal
                ? void authenticate(unlockLocalWallet)
                : setAccessMode('create')
            }
            disabled={loading}
            accessibilityLabel={
              hasLocal ? 'Unlock TapPay wallet' : 'Create TapPay wallet'
            }
            accessibilityState={{disabled: loading}}
          >
            <UserKeyIcon size={24} color={primaryInk} />
            <Text style={[styles.welcomeButtonText, {color: primaryInk}]}>
              {hasLocal ? 'Unlock TapPay wallet' : 'Create TapPay wallet'}
            </Text>
            {loading ? (
              <ActivityIndicator color={primaryInk} />
            ) : (
              <ArrowRightIcon size={22} color={primaryInk} />
            )}
          </PressableScale>
          <PressableScale
            style={[
              styles.welcomeButton,
              isDark
                ? styles.welcomeSecondaryDark
                : styles.welcomeSecondaryLight,
            ]}
            contentStyle={styles.welcomeButtonInner}
            onPress={() =>
              hasLocal
                ? Alert.alert(
                    'Remove this device wallet?',
                    'Log out keeps your wallet and history. Removing the wallet needs your phrase or a working recovery passkey to restore it. History is preserved.',
                    [
                      {text: 'Cancel', style: 'cancel'},
                      {
                        text: 'Remove from this device',
                        style: 'destructive',
                        onPress: () =>
                          void authenticate(async () => {
                            await forgetLocalWallet();
                            setHasLocal(false);
                          }),
                      },
                    ]
                  )
                : setAccessMode('import')
            }
            disabled={loading}
            accessibilityLabel={
              hasLocal
                ? 'Remove wallet from this device'
                : 'Import recovery phrase or key'
            }
          >
            <WalletIcon size={24} color={ink} />
            <Text style={[styles.welcomeButtonText, {color: ink}]}>
              {hasLocal
                ? 'Use another wallet'
                : 'Import recovery phrase or key'}
            </Text>
          </PressableScale>
        </View>

        {hasLocal && (
          <PressableScale
            disabled={loading}
            onPress={() => setAccessMode('import')}
            accessibilityLabel="Restore with recovery phrase or key"
          >
            <Text style={[styles.welcomeFine, {color: colors.accent}]}>
              Restore with recovery phrase or key
            </Text>
          </PressableScale>
        )}

        <PressableScale
          disabled={loading}
          onPress={() => void authenticate(recoverWithPasskey)}
          accessibilityLabel="Recover with passkey"
        >
          <Text style={[styles.welcomeFine, {color: colors.accent}]}>
            Recover with passkey
          </Text>
        </PressableScale>
        {!hasLocal && (
          <PressableScale
            disabled={loading}
            onPress={handleConnect}
            accessibilityLabel="Connect external Solana wallet"
          >
            <Text style={[styles.welcomeFine, {color: colors.accent}]}>
              Connect external Solana wallet
            </Text>
          </PressableScale>
        )}

        <Text style={[styles.welcomeFine, {color: colors.textMuted}]}>
          Protected with fingerprint, face or screen lock.{'\n'}Keep your
          recovery phrase backed up.
        </Text>
      </ScrollView>
      <WalletAccessSheet
        mode={accessMode}
        onClose={() => setAccessMode(null)}
      />
    </View>
  );
}
function createStyles(colors: AppColors) {
  return StyleSheet.create({
  welcomeRoot: {flex: 1},
  welcomeHero: {position: 'absolute', left: 0, right: 0},
  welcomeHeroImage: {width: '100%', height: '100%'},
  welcomeHeroFade: {position: 'absolute', top: 0, left: 0},
  welcomeScroll: {flex: 1},
  welcomeContent: {flexGrow: 1, paddingHorizontal: 24},
  welcomeBrand: {flexDirection: 'row', alignItems: 'center', gap: 10},
  welcomeBrandText: {fontSize: 20, fontWeight: '600', letterSpacing: -0.3},
  welcomeSpacer: {flexGrow: 1},
  welcomeHeadline: {fontSize: 34, fontWeight: '700', letterSpacing: -0.8, lineHeight: 39},
  welcomeSub: {marginTop: 10, fontSize: 15, lineHeight: 21, letterSpacing: -0.2},
  welcomeCta: {marginTop: 30, gap: 12},
  welcomeButton: {width: '100%', borderRadius: 26, overflow: 'hidden'},
  welcomePrimaryDark: {backgroundColor: '#ECEBF1'},
  welcomePrimaryLight: {backgroundColor: '#0B0B0D'},
  welcomeSecondaryDark: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  welcomeSecondaryLight: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.10)',
  },
  welcomeButtonInner: {
    minHeight: 54,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 20,
    gap: 12,
  },
  welcomeButtonText: {flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '600', letterSpacing: -0.2},
  welcomeFine: {marginTop: 26, fontSize: 13, lineHeight: 18, textAlign: 'center'},
  screenWrapper: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  welcomeHeroContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textMuted,
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  welcomeTitle: {
    fontSize: 56,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -1.8,
    lineHeight: 60,
  },
  bottomCtaSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryPillButton: {
    width: '100%',
    backgroundColor: colors.accent,
    paddingVertical: 18,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  primaryPillText: {
    color: colors.textOnAccent,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  secondaryPillButton: {
    width: '100%',
    backgroundColor: colors.surfaceSolid,
    paddingVertical: 18,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    marginBottom: 16,
  },
  secondaryPillText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  secondaryTextButton: {
    paddingVertical: 10,
  },
  secondaryText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  innerContent: {
    paddingTop: 10,
    paddingBottom: 30,
  },
  backButton: {
    marginBottom: 20,
  },
  backText: {
    fontSize: 16,
    color: colors.accent,
    fontWeight: '600',
  },
  stepIndicator: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSubtle,
    letterSpacing: 1,
    marginBottom: 8,
  },
  viewTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.8,
    marginBottom: 8,
  },
  viewSubtitle: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
    marginBottom: 28,
  },
  textInput: {
    backgroundColor: colors.surfaceSolid,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 16,
    color: colors.text,
    fontSize: 15,
    fontFamily: 'monospace',
    marginBottom: 24,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSolid,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginBottom: 24,
  },
  atSymbol: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.accent,
    marginRight: 8,
  },
  usernameInput: {
    flex: 1,
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
    padding: 0,
    backgroundColor: 'transparent',
  },
  credentialCard: {
    backgroundColor: colors.surfaceSolid,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
    borderRadius: 16,
    padding: 18,
    marginBottom: 18,
  },
  credentialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  credentialLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSubtle,
    letterSpacing: 0.8,
  },
  copyActionText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.success,
    letterSpacing: 0.6,
  },
  credentialValueMono: {
    color: colors.text,
    fontSize: 13,
    fontFamily: 'monospace',
    lineHeight: 18,
  },
  suggestionsContainer: {
    marginBottom: 24,
  },
  suggestionsTitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  suggestionsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  suggestionChip: {
    backgroundColor: colors.surfaceSolid,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
  },
  suggestionText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  welcomeNote: {
    marginTop: 18,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  dangerText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  phraseInput: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  wordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  wordCell: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSolid,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
  },
  wordIndex: {
    width: 24,
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  wordText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  wordPrompt: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  wordInput: {
    backgroundColor: colors.surfaceSolid,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
    marginBottom: 16,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    marginBottom: 14,
  },
  });
}
