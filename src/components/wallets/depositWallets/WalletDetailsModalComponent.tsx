import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CustomInputComponent from '@/components/common/CustomInputComponent';
import CustomSelectComponent from '@/components/common/CustomSelectComponent';
import { showToastMessage } from '@/components/common/ToastMessagesComponent';
import { useLoadWalletMutation } from '@/redux/features/wallet/walletApis';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectCardholderId, selectEmail, selectWalletId } from '@/redux/slice/user/userSlice';
import { setShowErrorBanner } from '@/redux/slice/utility/utilitySlice';
import { logoutUser } from '@/redux/thunks/userThunks';
import type { WalletItemType } from '@/types/wallets/depositWalletsTypes';
import { extractApiErrorMessage, formatDecimalFixed } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDownToLine, ArrowLeft, TrendingUp, X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, type SubmitHandler } from 'react-hook-form';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { z } from 'zod';

type TransactionPeriod = 'daily' | 'monthly' | 'yearly';

const PERIOD_TABS: { id: TransactionPeriod; label: string }[] = [
    { id: 'daily', label: 'Daily' },
    { id: 'monthly', label: 'Monthly' },
    { id: 'yearly', label: 'Yearly' },
];

const NETWORK_OPTIONS = [
    { label: 'Ethereum', value: 'ETHEREUM' },
    { label: 'Polygon', value: 'POLYGON' },
];

const CryptoNetworkEnum = z.enum(['ETHEREUM', 'TRON', 'POLYGON', 'BSC']);

const STATUS_BADGE_STYLES: Record<string, { container: string; dot: string; text: string }> = {
    ACTIVE: {
        container: 'bg-[var(--color-status-success-bg)]',
        dot: 'bg-[var(--color-status-success)]',
        text: 'text-[var(--color-status-success)]',
    },
    INACTIVE: {
        container: 'bg-[var(--color-status-danger-bg)]',
        dot: 'bg-[var(--color-status-danger)]',
        text: 'text-[var(--color-status-danger)]',
    },
    SUSPENDED: {
        container: 'bg-[var(--color-status-warning-bg)]',
        dot: 'bg-[var(--color-status-warning)]',
        text: 'text-[var(--color-status-warning)]',
    },
};

const createLoadWalletSchema = (walletType?: string) =>
    z
        .object({
            amount: z
                .string()
                .min(1, 'Amount is required')
                .refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
                    message: 'Amount must be a positive number',
                }),
            network: CryptoNetworkEnum.optional(),
        })
        .superRefine((data, ctx) => {
            if (walletType === 'CRYPTO' && !data.network) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: 'Network is required for crypto wallet',
                    path: ['network'],
                });
            }
        });

type LoadWalletFormData = z.infer<ReturnType<typeof createLoadWalletSchema>>;

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
    return (
        <View className="flex-row items-center justify-between py-1.5">
            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">{label}</Text>
            <View className="items-end">{children}</View>
        </View>
    );
}

interface LoadWalletFormContentProps {
    wallet: WalletItemType;
    walletIdFromApi?: string | null | undefined;
    onBack: () => void;
    onSuccess: () => void;
}

function LoadWalletFormContent({
    wallet,
    walletIdFromApi,
    onBack,
    onSuccess,
}: LoadWalletFormContentProps) {
    const dispatch = useappDispatchType();
    const userEmail = useAppSelector(selectEmail);
    const userCardholderId = useAppSelector(selectCardholderId);
    const reduxWalletId = useAppSelector(selectWalletId);

    const isCrypto = wallet.wallet_type === 'CRYPTO';
    const [triggerLoadWallet, { isLoading: loadWalletIsSubmitting }] = useLoadWalletMutation();

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<LoadWalletFormData>({
        resolver: zodResolver(createLoadWalletSchema(wallet.wallet_type)),
        defaultValues: {
            amount: '',
            network: undefined,
        },
    });

    const onSubmit: SubmitHandler<LoadWalletFormData> = async (data) => {
        const effectiveWalletId = reduxWalletId || walletIdFromApi;

        if (!userEmail || !userCardholderId || !effectiveWalletId) {
            dispatch(
                setShowErrorBanner(
                    'Application facing issue — necessary user details not present in session. Please re-login.'
                )
            );
            return;
        }

        try {
            await triggerLoadWallet({
                email: userEmail,
                walletDetails: {
                    cardholderId: userCardholderId,
                    walletId: effectiveWalletId,
                    walletType: wallet.wallet_type,
                    walletCurrency: wallet.wallet_currency as 'USD' | 'SGD' | 'EUR' | 'USDT' | 'USDC',
                    amount: data.amount,
                    ...(isCrypto && data.network
                        ? { network: data.network as 'ETHEREUM' | 'POLYGON' }
                        : {}),
                },
            }).unwrap();

            showToastMessage({
                type: 'success',
                text2: 'Wallet loaded successfully.',
            });
            reset({ amount: '', network: undefined });
            onSuccess();
        } catch (error) {
            ShowInConsole('LoadWallet error:', error);
            const errorMessage = extractApiErrorMessage(
                error,
                'Failed to load wallet. Please try again later.'
            );
            const normalized = errorMessage.toLowerCase();

            if (normalized.includes('insufficient') && normalized.includes('funding account balance')) {
                if (wallet.wallet_type === 'FIAT') {
                    showToastMessage({
                        type: 'error',
                        text2: 'Insufficient USD funding account balance. Please try again after prefunding to USD account.',
                    });
                } else if (wallet.wallet_currency === 'USDT') {
                    showToastMessage({
                        type: 'error',
                        text2: `Insufficient USDT funding account balance. Please try again after prefunding to USDT ${data.network ?? ''} account.`,
                    });
                } else {
                    showToastMessage({
                        type: 'error',
                        text2: `Insufficient USDC funding account balance. Please try again after prefunding to USDC ${data.network ?? ''} address.`,
                    });
                }
            } else if (normalized.includes('active funding account not found')) {
                showToastMessage({
                    type: 'error',
                    text2: 'Active prefund account not found. Please contact admin.',
                });

                setTimeout(() => {
                    showToastMessage({
                        type: 'error',
                        text2: 'You are being logged out.',
                    });
                }, 1000);

                setTimeout(() => {
                    void dispatch(logoutUser());
                }, 2000);
            } else if (normalized.includes('user wallet does not exists')) {
                showToastMessage({
                    type: 'error',
                    text2: `${wallet.wallet_currency} wallet does not exist. Please create ${wallet.wallet_currency}.`,
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to load wallet. Please try again later.',
                });
            }
        }
    };

    return (
        <KeyboardAwareScrollView
            bottomOffset={60}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            className="px-6 py-5"
            contentContainerStyle={{ paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
        >
            <View className="flex-col gap-5">
                {/* Wallet info summary */}
                <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-2">
                    <DetailRow label="Account Balance">
                        <Text className="text-xs font-bold text-[var(--color-ink)]">
                            {formatDecimalFixed(wallet.account_balance)}
                        </Text>
                    </DetailRow>
                    <DetailRow label="Available Balance">
                        <Text className="text-xs font-bold text-[var(--color-status-success)]">
                            {formatDecimalFixed(wallet.available_balance)}
                        </Text>
                    </DetailRow>
                    <DetailRow label="Currency">
                        <Text className="text-xs font-bold uppercase text-[var(--color-ink)]">
                            {wallet.wallet_currency}
                        </Text>
                    </DetailRow>
                    <DetailRow label="Status">
                        <Text className="text-xs font-bold text-[var(--color-ink)]">
                            {wallet.wallet_status}
                        </Text>
                    </DetailRow>
                </View>

                {/* Amount */}
                <Controller
                    name="amount"
                    control={control}
                    render={({ field }) => (
                        <CustomInputComponent
                            id="loadWallet-amount"
                            label="Amount"
                            placeholder="Enter amount"
                            keyboardType="decimal-pad"
                            fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                            value={field.value}
                            onChangeText={field.onChange}
                            onBlur={field.onBlur}
                            error={errors.amount?.message}
                        />
                    )}
                />

                {/* Wallet Currency (Read-only) */}
                <CustomInputComponent
                    id="loadWallet-currency"
                    label="Wallet Currency"
                    placeholder="Wallet currency"
                    value={wallet.wallet_currency}
                    editable={false}
                    fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                    inputClassname="bg-[var(--color-app-subtle)] text-[var(--color-ink-muted)]"
                />

                {/* Network (Crypto only) */}
                {isCrypto ? (
                    <Controller
                        name="network"
                        control={control}
                        render={({ field }) => (
                            <CustomSelectComponent
                                id="loadWallet-network"
                                fieldLabel="Network"
                                placeholder="Select network"
                                labels={NETWORK_OPTIONS}
                                fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                value={field.value ?? null}
                                onChange={field.onChange}
                                error={errors.network?.message}
                            />
                        )}
                    />
                ) : null}

                {/* Footer Actions */}
                <View className="mt-2 flex-row items-center gap-3 pt-4 border-t border-[var(--color-line)]">
                    <View className="flex-1">
                        <CustomButtonComponent
                            id="loadWallet-cancel-btn"
                            label="Back"
                            variant="outline"
                            onPress={onBack}
                            disabled={loadWalletIsSubmitting}
                        />
                    </View>

                    <View className="flex-1">
                        <CustomButtonComponent
                            id="loadWallet-submit-btn"
                            label="Load Wallet"
                            variant="navy"
                            onPress={() => void handleSubmit(onSubmit)()}
                            showButtonLoader={loadWalletIsSubmitting}
                        />
                    </View>
                </View>
            </View>
        </KeyboardAwareScrollView>
    );
}

interface WalletDetailsModalComponentProps {
    isOpen: boolean;
    onClose: () => void;
    wallet: WalletItemType | null;
    walletIdFromApi?: string | null | undefined;
    canAccessLoadWallet: boolean;
}

export default function WalletDetailsModalComponent({
    isOpen,
    onClose,
    wallet,
    walletIdFromApi,
    canAccessLoadWallet,
}: WalletDetailsModalComponentProps) {
    const [activePeriod, setActivePeriod] = useState<TransactionPeriod>('daily');
    const [mode, setMode] = useState<'details' | 'load'>('details');

    const handleClose = () => {
        setMode('details');
        setActivePeriod('daily');
        onClose();
    };

    if (!wallet) return null;

    const statusStyle = STATUS_BADGE_STYLES[wallet.wallet_status] ?? {
        container: 'bg-[var(--color-app-subtle)]',
        dot: 'bg-[var(--color-ink-muted)]',
        text: 'text-[var(--color-ink-muted)]',
    };

    const txData = {
        daily: wallet.daily_transaction,
        monthly: wallet.monthly_transaction,
        yearly: wallet.yearly_transaction,
    };
    const activeTx = txData[activePeriod];

    return (
        <Modal
            animationType="slide"
            transparent
            visible={isOpen}
            onRequestClose={handleClose}
        >
            <View className="flex-1 bg-black/60 justify-end">
                <Pressable
                    className="flex-1"
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close wallet details modal"
                />

                <View className="w-full max-h-[90%] rounded-t-3xl border-t border-[var(--color-line)] bg-[var(--color-app-surface)] shadow-2xl pb-6">
                    {/* Header */}
                    <View className="flex-row items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-app-subtle)] rounded-t-3xl px-6 py-4">
                        <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                            {mode === 'load' ? (
                                <Pressable
                                    onPress={() => setMode('details')}
                                    hitSlop={8}
                                    className="h-8 w-8 items-center justify-center rounded-full bg-[var(--color-app-surface)] border border-[var(--color-line)]"
                                    accessibilityRole="button"
                                    accessibilityLabel="Back to wallet details"
                                >
                                    <ArrowLeft size={16} color="#0c1830" />
                                </Pressable>
                            ) : null}

                            <View className="flex-1">
                                <Text className="text-lg font-bold text-[var(--color-ink)]">
                                    {mode === 'load' ? 'Load Wallet' : 'Wallet Details'}
                                </Text>
                                {mode === 'load' ? (
                                    <Text className="text-xs text-[var(--color-ink-muted)]">
                                        {wallet.wallet_currency} •{' '}
                                        {wallet.wallet_type === 'FIAT'
                                            ? 'Fiat Currency Wallet'
                                            : 'Crypto Currency Wallet'}
                                    </Text>
                                ) : null}
                            </View>
                        </View>

                        <Pressable
                            onPress={handleClose}
                            className="h-8 w-8 items-center justify-center rounded-full bg-[var(--color-app-surface)] border border-[var(--color-line)]"
                            accessibilityRole="button"
                            accessibilityLabel="Close modal"
                        >
                            <X size={18} color="#0c1830" />
                        </Pressable>
                    </View>

                    {mode === 'load' ? (
                        <LoadWalletFormContent
                            wallet={wallet}
                            walletIdFromApi={walletIdFromApi}
                            onBack={() => setMode('details')}
                            onSuccess={handleClose}
                        />
                    ) : (
                        <ScrollView
                            className="px-6 py-5"
                            contentContainerStyle={{ paddingBottom: 24 }}
                            showsVerticalScrollIndicator={false}
                        >
                            <View className="flex-col gap-6">
                                {/* Top identity & Load Wallet CTA */}
                                <View className="flex-row items-center justify-between gap-3">
                                    <View className="flex-col gap-1.5 flex-1">
                                        <Text className="text-2xl font-bold uppercase tracking-wide text-[var(--color-ink)]">
                                            {wallet.wallet_currency}
                                        </Text>
                                        <Text className="text-xs text-[var(--color-ink-muted)]">
                                            {wallet.wallet_type === 'FIAT'
                                                ? 'Fiat Currency Wallet'
                                                : 'Crypto Currency Wallet'}
                                        </Text>
                                        <View className={`mt-1 self-start flex-row items-center gap-1.5 rounded-full px-2.5 py-0.5 ${statusStyle.container}`}>
                                            <View className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                                            <Text className={`text-xs font-semibold ${statusStyle.text}`}>
                                                {wallet.wallet_status}
                                            </Text>
                                        </View>
                                    </View>

                                    {canAccessLoadWallet ? (
                                        <View className="w-36">
                                            <CustomButtonComponent
                                                id="walletDetails-loadWallet-btn"
                                                variant="navy"
                                                onPress={() => setMode('load')}
                                            >
                                                <View className="flex-row items-center gap-1.5">
                                                    <ArrowDownToLine size={14} color="#ffffff" />
                                                    <Text className="text-xs font-semibold text-white">
                                                        Load Wallet
                                                    </Text>
                                                </View>
                                            </CustomButtonComponent>
                                        </View>
                                    ) : null}
                                </View>

                                {/* Section: WALLET INFO */}
                                <View className="flex-col gap-2 pt-4 border-t border-[var(--color-line)]">
                                    <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">
                                        — WALLET INFO
                                    </Text>
                                    <DetailRow label="Wallet type">
                                        <Text className="text-xs font-bold uppercase text-[var(--color-ink)]">
                                            {wallet.wallet_type}
                                        </Text>
                                    </DetailRow>
                                    <DetailRow label="Currency">
                                        <Text className="text-xs font-bold uppercase text-[var(--color-ink)]">
                                            {wallet.wallet_currency}
                                        </Text>
                                    </DetailRow>
                                    <DetailRow label="Account balance">
                                        <Text className="text-xs font-bold text-[var(--color-ink)]">
                                            {formatDecimalFixed(wallet.account_balance, wallet.wallet_currency)}
                                        </Text>
                                    </DetailRow>
                                    <DetailRow label="Available balance">
                                        <Text className="text-xs font-bold text-[var(--color-status-success)]">
                                            {formatDecimalFixed(wallet.available_balance, wallet.wallet_currency)}
                                        </Text>
                                    </DetailRow>
                                    <DetailRow label="Holding amount">
                                        <Text className="text-xs font-bold text-[var(--color-status-warning)]">
                                            {formatDecimalFixed(wallet.holding_amount, wallet.wallet_currency)}
                                        </Text>
                                    </DetailRow>
                                </View>

                                {/* Section: TRANSACTIONS */}
                                <View className="flex-col gap-4 pt-4 border-t border-[var(--color-line)]">
                                    <View className="flex-row items-center gap-2">
                                        <TrendingUp size={14} color="#8a93a8" />
                                        <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                            — TRANSACTIONS
                                        </Text>
                                    </View>

                                    {/* Period Toggle */}
                                    <View className="flex-row items-center gap-1.5 rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-1">
                                        {PERIOD_TABS.map((tab) => {
                                            const isActive = activePeriod === tab.id;
                                            return (
                                                <Pressable
                                                    key={tab.id}
                                                    testID={`walletDetails-txPeriod-${tab.id}-btn`}
                                                    onPress={() => setActivePeriod(tab.id)}
                                                    className={`flex-1 items-center rounded-lg py-2 px-3 ${
                                                        isActive
                                                            ? 'bg-[var(--color-app-surface)] border border-[var(--color-line)]'
                                                            : ''
                                                    }`}
                                                >
                                                    <Text
                                                        className={`text-xs font-semibold ${
                                                            isActive
                                                                ? 'text-[var(--color-ink)]'
                                                                : 'text-[var(--color-ink-muted)]'
                                                        }`}
                                                    >
                                                        {tab.label}
                                                    </Text>
                                                </Pressable>
                                            );
                                        })}
                                    </View>

                                    {/* Period Meta Info */}
                                    {activeTx && 'date' in activeTx ? (
                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                            Date:{' '}
                                            <Text className="font-semibold text-[var(--color-ink-soft)]">
                                                {new Date(activeTx.date).toLocaleDateString('en-GB', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}
                                            </Text>
                                        </Text>
                                    ) : null}

                                    {activeTx && 'month' in activeTx ? (
                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                            Period:{' '}
                                            <Text className="font-semibold text-[var(--color-ink-soft)]">
                                                {new Date(activeTx.year, activeTx.month - 1).toLocaleDateString('en-GB', {
                                                    month: 'long',
                                                    year: 'numeric',
                                                })}
                                            </Text>
                                        </Text>
                                    ) : null}

                                    {activeTx && 'year' in activeTx && !('month' in activeTx) ? (
                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                            Year:{' '}
                                            <Text className="font-semibold text-[var(--color-ink-soft)]">
                                                {activeTx.year}
                                            </Text>
                                        </Text>
                                    ) : null}

                                    {/* Credit / Debit Cards */}
                                    <View className="flex-row gap-3">
                                        <View className="flex-1 flex-col gap-1 rounded-xl bg-[var(--color-status-success-bg)] p-4">
                                            <Text className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-status-success)]">
                                                Credit
                                            </Text>
                                            <Text className="text-base font-bold text-[var(--color-status-success)]">
                                                {formatDecimalFixed(activeTx?.credit)}
                                            </Text>
                                            <Text className="text-[10px] uppercase text-[var(--color-status-success)] opacity-80">
                                                {wallet.wallet_currency}
                                            </Text>
                                        </View>

                                        <View className="flex-1 flex-col gap-1 rounded-xl bg-[var(--color-status-danger-bg)] p-4">
                                            <Text className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-status-danger)]">
                                                Debit
                                            </Text>
                                            <Text className="text-base font-bold text-[var(--color-status-danger)]">
                                                {formatDecimalFixed(activeTx?.debit)}
                                            </Text>
                                            <Text className="text-[10px] uppercase text-[var(--color-status-danger)] opacity-80">
                                                {wallet.wallet_currency}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        </ScrollView>
                    )}
                </View>
            </View>
        </Modal>
    );
}
