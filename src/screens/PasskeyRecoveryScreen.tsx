import React, {useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useWallet} from '../context/WalletContext';
import {useTheme} from '../context/ThemeContext';
import {Group, Row, tileColors} from '../components/IosList';
import AmbientBackground from '../components/AmbientBackground';
import PressableScale from '../components/PressableScale';
import type {AppColors} from '../theme';
export default function PasskeyRecoveryScreen() {
  const {address, disconnect} = useWallet(),
    {colors} = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [busy, setBusy] = useState(false),
    status = {linked: !!address},
    available = true;
  const confirmLink = () =>
    Alert.alert(
      'Wallet Recovery',
      'Open your Solana wallet and follow its account recovery instructions. Never enter your seed phrase or private key into TapPay.',
    );
  const remove = () =>
    Alert.alert(
      'Disconnect TapPay?',
      'Your assets and wallet recovery remain in your wallet app.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await disconnect();
            } catch (error) {
              Alert.alert('Wallet connection', (error as Error).message);
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  const updated = undefined;

  return (
    <View style={styles.container}>
      <AmbientBackground />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>⚿</Text>
          </View>
          <Text style={styles.title}>Wallet Recovery</Text>
          <Text style={styles.sub}>
            Recover your account inside your Solana wallet, then reconnect it to
            TapPay. Your wallet manages its own fingerprint, face and recovery
            settings.
          </Text>
        </View>

        <Group title="Status">
          <Row
            icon={{
              bg: status.linked ? tileColors.green : tileColors.gray,
              glyph: status.linked ? '✓' : '–',
            }}
            title={
              !available
                ? 'Unavailable'
                : status.linked
                ? 'Linked'
                : 'Not set up'
            }
            subtitle={
              !available
                ? 'Connect your Solana wallet to continue.'
                : status.linked && updated
                ? `Connected ${updated}`
                : undefined
            }
            chevron={false}
          />
        </Group>

        {available ? (
          <Group footer="Your connected wallet manages recovery. TapPay stores authorization only and never holds your recovery phrase.">
            <PressableScale
              onPress={confirmLink}
              disabled={busy}
              accessibilityLabel="Wallet recovery instructions">
              <View style={styles.action}>
                {busy ? (
                  <ActivityIndicator color={colors.accent} />
                ) : (
                  <Text style={styles.actionText}>
                    {status.linked
                      ? 'Wallet Recovery Instructions'
                      : 'Set Up Wallet Recovery'}
                  </Text>
                )}
              </View>
            </PressableScale>
            {status.linked ? (
              <PressableScale
                onPress={remove}
                disabled={busy}
                accessibilityLabel="Disconnect TapPay">
                <View style={styles.action}>
                  <Text style={[styles.actionText, {color: colors.danger}]}>
                    Disconnect TapPay
                  </Text>
                </View>
              </PressableScale>
            ) : null}
          </Group>
        ) : null}

        <Group title="How it works">
          <Row
            title="Keys stay in your wallet"
            subtitle="TapPay uses wallet approval and never imports your secret key or phrase."
            chevron={false}
          />
          <Row
            title="Recover in your wallet"
            subtitle="Follow the recovery instructions supplied by your Solana wallet."
            chevron={false}
          />
          <Row
            title="Connect again"
            subtitle="Once restored, connect the same wallet to recover your TapPay username."
            chevron={false}
          />
        </Group>
      </ScrollView>
    </View>
  );
}

function createStyles(c: AppColors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: c.background},
    content: {padding: 20, paddingBottom: 48},
    header: {alignItems: 'center', paddingVertical: 12, gap: 6},
    badge: {width: 72, height: 72, borderRadius: 18, backgroundColor: '#0A84FF', alignItems: 'center', justifyContent: 'center'},
    badgeText: {fontSize: 34, color: '#FFFFFF'},
    title: {fontSize: 24, fontWeight: '700', color: c.text, marginTop: 6},
    sub: {fontSize: 15, color: c.textMuted, textAlign: 'center', lineHeight: 21, maxWidth: 320},
    action: {alignItems: 'center', justifyContent: 'center', minHeight: 50, paddingHorizontal: 16},
    actionText: {fontSize: 17, color: c.accent},
  });
}
