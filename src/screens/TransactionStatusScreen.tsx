import React, {useState, useEffect, useRef, useMemo, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Linking,
  Animated,
  Easing,
  ScrollView,
  Alert,
} from 'react-native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RouteProp} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {RootStackParamList} from '../navigation/AppNavigator';
import {getExplorerTxUrl, CLUSTER} from '../config/solana';
import {useWallet} from '../context/WalletContext';
import {triggerHaptic} from '../utils/haptics';
import {
  getTransactionHistory,
  initHistory,
  subscribeHistory,
} from '../services/history';
import {reconcilePendingTransactions} from '../services/txReconcile';
import type {PaymentRecord} from '../types/payment';
import {ExternalLinkIcon, ContactlessWave} from '../components/AppIcons';
import PressableScale from '../components/PressableScale';
import AmbientBackground from '../components/AmbientBackground';
import SuccessBurst from '../components/SuccessBurst';
import {playSound, announcePayment} from '../utils/sounds';
import {useTheme} from '../context/ThemeContext';
import type {AppColors} from '../theme';
import {paymentMethodLabel} from '../utils/paymentPresentation';
type Props = {
  navigation: NativeStackNavigationProp<
    RootStackParamList,
    'TransactionStatus'
  >;
  route: RouteProp<RootStackParamList, 'TransactionStatus'>;
};
export default function TransactionStatusScreen({navigation, route}: Props) {
  const {address, username, refresh} = useWallet(),
    {colors} = useTheme(),
    insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const getRecord = useCallback(
    () =>
      address
        ? getTransactionHistory(address).find(
            item => item.id === route.params.recordId
          )
        : undefined,
    [address, route.params.recordId]
  );
  const [record, setRecord] = useState<PaymentRecord | undefined>(getRecord),
    [lookupError, setLookupError] = useState(''),
    [delayed, setDelayed] = useState(false);
  const initialStatus = useRef(getRecord()?.status).current;
  const status =
    record?.status === 'confirmed'
      ? 'confirmed'
      : record?.status === 'failed' || lookupError
      ? 'failed'
      : delayed
      ? 'delayed'
      : 'pending';
  const notSent = record?.status === 'expired',
    isReceived = record?.direction === 'received';
  const amount = record?.amount || '…',
    displaySymbol = record?.tokenSymbol || 'SOL',
    txHash = record?.signature || '',
    isRealTxHash = !!txHash;
  const errorMessage = record?.error || lookupError;
  const own = {
    primary: username ? `@${username}` : address || '',
    secondary: username ? address || '' : undefined,
  };
  const other = {
    primary: record?.counterpartyUsername
      ? `@${record.counterpartyUsername}`
      : record?.counterparty || '',
    secondary: record?.counterpartyUsername ? record.counterparty : undefined,
  };
  const fromParty = isReceived ? other : own,
    toParty = isReceived ? own : other;
  const timestampLabel = new Date(
    record?.confirmedAt || record?.timestamp || Date.now()
  ).toLocaleString();
  const amountColor = isReceived ? colors.success : colors.text;
  const canReplace = false,
    replacing = false;
  const noReplacement = () =>
    Alert.alert(
      'Payment already submitted',
      'A broadcast Solana payment cannot be cancelled or replaced from this screen. Check its verified status before retrying.'
    );
  const confirmSpeedUp = noReplacement,
    confirmCancel = noReplacement;
  const openExplorer = () => {
    if (txHash) void Linking.openURL(getExplorerTxUrl(txHash, record?.cluster));
  };
  const checkAgain = async () => {
    if (!address) return;
    setDelayed(false);
    try {
      await reconcilePendingTransactions(address);
      setRecord(getRecord());
    } catch (error) {
      Alert.alert('Status unavailable', (error as Error).message);
    }
  };
  const successPlayed = useRef(false);
  const onSuccessStart = () => {
    if (
      !successPlayed.current &&
      (route.params.celebrate || initialStatus !== 'confirmed')
    ) {
      successPlayed.current = true;
      triggerHaptic.notificationSuccess();
      playSound('pay_success');
      if (record)
        void announcePayment(
          record.direction,
          record.amount,
          record.tokenSymbol
        );
    }
  };
  useEffect(() => {
    navigation.setOptions({headerShown: false});
  }, [navigation]);
  useEffect(() => {
    if (!address) return;
    const update = () => {
      const found = getRecord();
      setRecord(found);
      if (found) setLookupError('');
    };
    const off = subscribeHistory(update);
    void initHistory(address)
      .then(() => {
        update();
        if (!getRecord()) setLookupError('Receipt unavailable on this device.');
      })
      .catch(error => setLookupError(error.message));
    return off;
  }, [address, getRecord]);
  useEffect(() => {
    if (
      !address ||
      record?.status === 'confirmed' ||
      record?.status === 'failed'
    )
      return;
    const timer = setInterval(() => {
      void reconcilePendingTransactions(address).catch(() => {});
    }, 3000);
    const late = setTimeout(() => setDelayed(true), 30000);
    return () => {
      clearInterval(timer);
      clearTimeout(late);
    };
  }, [address, record?.status]);
  useEffect(() => {
    if (status === 'confirmed') void refresh();
  }, [status, refresh]);
  const background = <AmbientBackground />;

  if (notSent) {
    return (
      <View style={[styles.container, {paddingTop: insets.top + 40}]}>
        {background}
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>Payment request expired</Text>
          <Text style={styles.stateHint}>
            The request or transaction validity window has expired. Check
            History before attempting another payment.
          </Text>
          <View style={styles.amountChip}>
            <Text style={styles.amountChipText}>
              {amount} {displaySymbol}
            </Text>
          </View>
        </View>
        <View style={[styles.actions, {paddingBottom: insets.bottom + 20}]}>
          <PressableScale
            style={styles.primaryBtn}
            contentStyle={styles.btnInner}
            onPress={() => navigation.popToTop()}
          >
            <Text style={styles.primaryBtnText}>Done</Text>
          </PressableScale>
        </View>
      </View>
    );
  }

  if (status === 'pending') {
    return (
      <View style={[styles.container, {paddingTop: insets.top + 40}]}>
        {background}
        <View style={styles.centerState}>
          <PendingPulse accent={colors.accent} />
          <Text style={styles.stateTitle}>
            {isReceived ? 'Receiving…' : 'Sending…'}
          </Text>
          <Text style={styles.stateHint}>
            {isReceived
              ? 'Waiting for the sender to finish the transfer'
              : 'Waiting for verified Solana confirmation'}
          </Text>
          <View style={styles.amountChip}>
            <Text style={styles.amountChipText}>
              {amount} {displaySymbol}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (status === 'delayed') {
    return (
      <View style={[styles.container, {paddingTop: insets.top + 40}]}>
        {background}
        <View style={styles.centerState}>
          <PendingPulse accent={colors.accent} />
          <Text style={styles.stateTitle}>Still confirming</Text>
          <Text style={styles.stateHint}>
            {isReceived
              ? 'We have not seen this payment yet. It may still arrive. Check History in a moment.'
              : 'This is taking longer than usual. Your payment may still go through, so please do not send it again. It will update in History once the network confirms it.'}
          </Text>
          <View style={styles.amountChip}>
            <Text style={styles.amountChipText}>
              {amount} {displaySymbol}
            </Text>
          </View>
        </View>
        <View style={[styles.actions, {paddingBottom: insets.bottom + 20}]}>
          {canReplace && (
            <View style={styles.actionRow}>
              <PressableScale
                style={[styles.secondaryBtn, styles.actionRowBtn]}
                contentStyle={styles.btnInner}
                onPress={confirmSpeedUp}
                disabled={replacing}
              >
                <Text style={styles.secondaryBtnText}>Speed Up</Text>
              </PressableScale>
              <PressableScale
                style={[styles.secondaryBtn, styles.actionRowBtn]}
                contentStyle={styles.btnInner}
                onPress={confirmCancel}
                disabled={replacing}
              >
                <Text style={[styles.secondaryBtnText, {color: colors.danger}]}>
                  Cancel Payment
                </Text>
              </PressableScale>
            </View>
          )}
          <PressableScale
            style={styles.secondaryBtn}
            contentStyle={styles.btnInner}
            onPress={checkAgain}
          >
            <Text style={styles.secondaryBtnText}>Check Again</Text>
          </PressableScale>
          <PressableScale
            style={styles.primaryBtn}
            contentStyle={styles.btnInner}
            onPress={() => navigation.popToTop()}
          >
            <Text style={styles.primaryBtnText}>Done</Text>
          </PressableScale>
        </View>
      </View>
    );
  }

  if (status === 'failed') {
    return (
      <View style={[styles.container, {paddingTop: insets.top + 40}]}>
        {background}
        <View style={styles.centerState}>
          <SuccessBurst colors={['#FF453A', '#FF453A']} reduced />
          <Text style={styles.stateTitle}>Payment failed</Text>
          {errorMessage && <Text style={styles.stateHint}>{errorMessage}</Text>}
        </View>
        <View style={[styles.actions, {paddingBottom: insets.bottom + 20}]}>
          <PressableScale
            style={styles.primaryBtn}
            contentStyle={styles.btnInner}
            onPress={() => navigation.popToTop()}
          >
            <Text style={styles.primaryBtnText}>Done</Text>
          </PressableScale>
        </View>
      </View>
    );
  }

  const rows: {k: string; v: string; sub?: string}[] = [
    {k: 'From', v: fromParty.primary, sub: fromParty.secondary},
    {k: 'To', v: toParty.primary, sub: toParty.secondary},
    {k: 'Network', v: `Solana ${record?.cluster || CLUSTER}`},
    {k: 'Payment method', v: record ? paymentMethodLabel(record) : 'Unknown'},
    {k: 'Time', v: timestampLabel},
  ];
  if (isRealTxHash) {
    rows.push({k: 'Transaction hash', v: txHash});
  }
  if (record?.reference)
    rows.push({k: 'Request reference', v: record.reference});
  if (record?.mint) rows.push({k: 'Token mint', v: record.mint});
  if (record?.counterpartyUsernameSource === 'current')
    rows.push({k: 'Username lookup', v: 'Current registered handle'});
  if (record?.counterpartyKind === 'token-account')
    rows.push({k: 'Counterparty', v: 'Token account; owner unavailable'});
  if (record?.counterpartyKind === 'mint-authority')
    rows.push({k: 'Counterparty', v: 'Token mint authority'});
  record?.relatedAddresses?.forEach((value, index) =>
    rows.push({k: `Related account ${index + 1}`, v: value})
  );

  return (
    <View style={[styles.container, {paddingTop: insets.top + 8}]}>
      {background}
      <ScrollView
        contentContainerStyle={[styles.scrollContent, {paddingBottom: 16}]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <SuccessBurst
            colors={['#30D158', '#30D158']}
            onStart={onSuccessStart}
          />
          <Text style={styles.stateTitle}>
            {isReceived ? 'Payment received' : 'Payment sent'}
          </Text>
          <Text
            style={[styles.bigAmount, {color: amountColor}]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {isReceived ? '+' : '−'}
            {amount}
            <Text style={styles.bigUnit}> {displaySymbol}</Text>
          </Text>
          <Text style={styles.heroSub}>
            {isReceived ? 'from ' : 'to '}
            {isReceived ? fromParty.primary : toParty.primary}
          </Text>
        </View>

        <View style={styles.ticket}>
          {rows.map((r, i) => (
            <View
              key={r.k}
              style={[styles.ticketRow, i > 0 && styles.ticketRowBorder]}
            >
              <Text style={styles.ticketKey}>{r.k}</Text>
              <View style={styles.ticketValWrap}>
                <Text selectable style={styles.ticketVal}>
                  {r.v}
                </Text>
                {!!r.sub && (
                  <Text selectable style={styles.ticketSub}>
                    {r.sub}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>

        {isRealTxHash && (
          <PressableScale
            onPress={openExplorer}
            contentStyle={styles.explorerLink}
          >
            <Text style={styles.explorerLinkText}>View on explorer</Text>
            <ExternalLinkIcon size={14} color={colors.accent} />
          </PressableScale>
        )}
      </ScrollView>

      <View style={[styles.actions, {paddingBottom: insets.bottom + 20}]}>
        <PressableScale
          style={styles.primaryBtn}
          contentStyle={styles.btnInner}
          onPress={() => navigation.popToTop()}
        >
          <Text style={styles.primaryBtnText}>Done</Text>
        </PressableScale>
      </View>
    </View>
  );
}

function PendingPulse({accent}: {accent: string}) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(p, {
        toValue: 1,
        duration: 1600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [p]);
  const ring = (off: number) => {
    const v = Animated.modulo(Animated.add(p, off), 1);
    return (
      <Animated.View
        style={{
          position: 'absolute',
          width: 88,
          height: 88,
          borderRadius: 44,
          borderWidth: 2,
          borderColor: accent,
          opacity: v.interpolate({
            inputRange: [0, 0.2, 1],
            outputRange: [0, 0.6, 0],
          }),
          transform: [
            {scale: v.interpolate({inputRange: [0, 1], outputRange: [1, 2.2]})},
          ],
        }}
      />
    );
  };
  return (
    <View
      style={{
        width: 200,
        height: 200,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {ring(0)}
      {ring(0.5)}
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          overflow: 'hidden',
          backgroundColor: '#0A84FF',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ContactlessWave size={38} color="#FFFFFF" />
      </View>
    </View>
  );
}
function createStyles(colors: AppColors) {
  return StyleSheet.create({
    container: {flex: 1, backgroundColor: colors.background},
    scrollContent: {paddingHorizontal: 20},
    centerState: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 10},
    hero: {alignItems: 'center', marginTop: 4, marginBottom: 8},
    stateTitle: {fontSize: 17, fontWeight: '600', color: colors.textMuted, marginTop: -30},
    stateHint: {fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20},
    amountChip: {marginTop: 8, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.surfaceSolid, borderWidth: 1, borderColor: colors.border},
    amountChipText: {fontSize: 16, fontWeight: '700', color: colors.text},
    bigAmount: {fontSize: 44, fontWeight: '700', letterSpacing: -1, marginTop: 6, maxWidth: '100%'},
    bigUnit: {fontSize: 18, fontWeight: '700', color: colors.textMuted, letterSpacing: 0},
    heroSub: {fontSize: 14, color: colors.textMuted, marginTop: 4},
    ticket: {
      marginTop: 18,
      borderRadius: 26,
      backgroundColor: 'rgba(255,255,255,0.08)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.18)',
      paddingHorizontal: 18,
    },
    ticketRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 15, gap: 16},
    ticketRowBorder: {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator},
    ticketKey: {fontSize: 13, color: colors.textMuted, fontWeight: '500'},
    ticketValWrap: {flex: 1, alignItems: 'flex-end'},
    ticketVal: {fontSize: 14, color: colors.text, fontWeight: '600'},
    ticketSub: {fontSize: 12, color: colors.textSubtle, marginTop: 2},
    notch: {position: 'absolute', top: '50%', width: 18, height: 18, borderRadius: 9, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, marginTop: -9},
    notchL: {left: -10},
    notchR: {right: -10},
    explorerLink: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 18},
    explorerLinkText: {fontSize: 15, fontWeight: '400', color: colors.accent},
    actions: {paddingHorizontal: 20, paddingTop: 8},
    actionRow: {flexDirection: 'row', gap: 12},
    actionRowBtn: {flex: 1},
    secondaryBtn: {borderRadius: 26, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', marginBottom: 12},
    secondaryBtnText: {fontSize: 17, fontWeight: '600', color: colors.text},
    primaryBtn: {borderRadius: 26, overflow: 'hidden', backgroundColor: colors.text},
    btnInner: {height: 52, alignItems: 'center', justifyContent: 'center'},
    primaryBtnText: {fontSize: 17, fontWeight: '600', color: colors.background},
  });
}
