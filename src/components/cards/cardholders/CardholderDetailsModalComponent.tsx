import CreateCardFormContent from '@/components/cards/createCard/CreateCardFormContent';
import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CustomInputComponent from '@/components/common/CustomInputComponent';
import { showToastMessage } from '@/components/common/ToastMessagesComponent';
import {
    useCreateWalletMutation,
    useGetAllWalletBalancesQuery,
    useGetWalletDetailsQuery,
    useWalletToWalletLoadMutation,
    walletApis,
} from '@/redux/features/wallet/walletApis';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import {
    selectEmail,
    selectUserId,
    selectWalletId,
    setWalletId,
} from '@/redux/slice/user/userSlice';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import type {
    CardholderItemType,
    WalletItemType,
    WalletsDetailsResponseDataType,
} from '@/types/cards/cardholderTypes';
import type { AllWalletBalancesResponseDataType } from '@/types/wallets/currencyConversionTypes';
import {
    extractApiErrorMessage,
    formatDecimalFixed,
    isNotFoundError,
} from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { zodResolver } from '@hookform/resolvers/zod';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    ArrowDownToLine,
    ArrowLeft,
    DollarSign,
    Plus,
    X,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Controller, useForm, type SubmitHandler } from 'react-hook-form';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { z } from 'zod';
import CardholderCardsSectionComponent from './CardholderCardsSectionComponent';
import CardholderCollapsibleSectionComponent from './CardholderCollapsibleSectionComponent';
import CardholderWalletSectionComponent from './CardholderWalletSectionComponent';

const KYC_STATUS_STYLES: Record<string, { bg: string; text: string }> = {
    PENDING: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    'IN-PROGRESS': { bg: 'bg-[var(--color-status-info-bg)]', text: 'text-[var(--color-status-info)]' },
    RFI: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    COMPLETED: { bg: 'bg-[var(--color-status-success-bg)]', text: 'text-[var(--color-status-success)]' },
};

const ACCOUNT_STATUS_STYLES: Record<string, { bg: string; text: string }> = {
    DISABLED: { bg: 'bg-[var(--color-status-danger-bg)]', text: 'text-[var(--color-status-danger)]' },
    'PRE-VERIFIED': { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    VERIFIED: { bg: 'bg-[var(--color-status-info-bg)]', text: 'text-[var(--color-status-info)]' },
    ACTIVE: { bg: 'bg-[var(--color-status-success-bg)]', text: 'text-[var(--color-status-success)]' },
};

function formatDob(iso: string): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
    return (
        <View className="flex-row items-center justify-between gap-3 py-1">
            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">{label}</Text>
            <Text className="flex-1 text-right text-xs font-semibold text-[var(--color-ink)]" numberOfLines={1}>
                {value || '—'}
            </Text>
        </View>
    );
}

const loadCardholderWalletSchema = z.object({
    amount: z
        .string({ error: 'Amount is required' })
        .trim()
        .min(1, 'Amount is required')
        .refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
            message: 'Amount must be a positive number',
        })
        .refine((val) => /^\d+(\.\d{1,4})?$/.test(val), {
            message: 'Amount must be a valid number with up to 4 decimal places',
        }),
});

type LoadCardholderWalletFormData = z.infer<typeof loadCardholderWalletSchema>;

interface LoadCardholderWalletFormContentProps {
    cardholder: CardholderItemType;
    wallet: WalletItemType | null;
    destinationWalletId: string;
    onBack: () => void;
    onSuccess: () => void;
}

function LoadCardholderWalletFormContent({
    cardholder,
    wallet,
    destinationWalletId,
    onBack,
    onSuccess,
}: LoadCardholderWalletFormContentProps) {
    const dispatch = useappDispatchType();
    const userEmail = useAppSelector(selectEmail);
    const userId = useAppSelector(selectUserId);
    const reduxWalletId = useAppSelector(selectWalletId);

    const { data: balancesData } = useGetAllWalletBalancesQuery(
        { email: userEmail!, cardholderId: cardholder.cardholder_id! },
        { skip: !userEmail || !cardholder.cardholder_id || !!reduxWalletId }
    );
    const fallbackWalletId = (
        balancesData?.data as AllWalletBalancesResponseDataType | undefined
    )?.walletId;
    const sourceWalletId = reduxWalletId || fallbackWalletId;

    useEffect(() => {
        if (fallbackWalletId && !reduxWalletId) {
            void AsyncStorage.setItem('userWalletId', fallbackWalletId);
            dispatch(setWalletId(fallbackWalletId));
        }
    }, [fallbackWalletId, reduxWalletId, dispatch]);

    const [triggerWalletToWalletLoad, { isLoading: isSubmitting }] =
        useWalletToWalletLoadMutation();

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<LoadCardholderWalletFormData>({
        resolver: zodResolver(loadCardholderWalletSchema),
        defaultValues: { amount: '' },
    });

    const handleFormSubmit: SubmitHandler<LoadCardholderWalletFormData> = async (
        formData
    ) => {
        if (!userEmail || !userId || !sourceWalletId) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary user details not present in session. Please re-login.'
                )
            );
            return;
        }

        if (!destinationWalletId) {
            showToastMessage({
                type: 'error',
                text2: 'Destination wallet ID not found. Please try again.',
            });
            return;
        }

        try {
            const result = await triggerWalletToWalletLoad({
                email: userEmail,
                loadDetails: {
                    sourceUserId: userId,
                    sourceWalletId,
                    destinationWalletId,
                    amount: formData.amount.trim(),
                },
            }).unwrap();

            ShowInConsole('Wallet to wallet load response:', result);
            showToastMessage({
                type: 'success',
                text2: 'Cardholder USD wallet loaded successfully.',
            });

            dispatch(
                walletApis.util.invalidateTags([
                    { type: 'Wallet', id: 'DETAILS' },
                    { type: 'Wallet', id: 'BALANCES' },
                ])
            );

            reset({ amount: '' });
            onSuccess();
        } catch (error) {
            ShowInConsole('Wallet to wallet load error:', error);
            const errorMessage = extractApiErrorMessage(
                error,
                'Failed to load cardholder wallet. Please try again later.'
            );
            const normalized = errorMessage.toLowerCase();

            if (normalized.includes('insufficient source usd wallet balance')) {
                showToastMessage({
                    type: 'error',
                    text2: 'Insufficient source USD wallet balance to complete this transfer.',
                });
            } else if (
                normalized.includes('source') &&
                (normalized.includes('wallet') || normalized.includes('wallets')) &&
                normalized.includes('not found')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: 'Admin wallet not found. Please try again.',
                });
            } else if (
                normalized.includes('active usd source wallet not found') &&
                normalized.includes('source usd wallet details not found')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: 'Admin USD wallet not found. Please try again.',
                });
            } else if (
                normalized.includes('destination') &&
                (normalized.includes('wallet') || normalized.includes('wallets')) &&
                normalized.includes('not found')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: 'Cardholder wallet not found. Please try again.',
                });
            } else if (
                normalized.includes('active usd destination wallet not found') &&
                normalized.includes('destination usd wallet details not found')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: 'Cardholder USD wallet not found. Please try again.',
                });
            } else if (normalized.includes('source and destination wallet cannot be the same')) {
                showToastMessage({
                    type: 'error',
                    text2: 'Admin and cardholder wallet cannot be same. Please try for different cardholder.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to load cardholder wallet. Please try again later.',
                });
            }
        }
    };

    return (
        <KeyboardAwareScrollView
            bottomOffset={60}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            className="flex-1 px-6 py-5"
            contentContainerStyle={{ paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
        >
            <View className="flex-col gap-5">
                {/* Recipient Cardholder */}
                <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-1.5">
                    <View className="flex-row items-center justify-between">
                        <Text className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                            Recipient Cardholder
                        </Text>
                        <View className="rounded border border-[var(--color-line)] bg-[var(--color-app-surface)] px-2 py-0.5">
                            <Text className="text-[10px] font-bold uppercase text-[var(--color-gold)]">
                                USD
                            </Text>
                        </View>
                    </View>
                    <Text className="text-sm font-bold text-[var(--color-ink)]">
                        {cardholder.full_name}
                    </Text>
                    <Text className="text-xs text-[var(--color-ink-muted)]">
                        {cardholder.email}
                    </Text>
                </View>

                {/* Destination Wallet Balance */}
                {wallet ? (
                    <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-2">
                        <View className="flex-row items-center justify-between pb-2 border-b border-[var(--color-line)]">
                            <View className="flex-row items-center gap-2">
                                <View className="rounded-lg bg-[var(--color-navy)] p-1.5">
                                    <DollarSign size={14} color="#d49a4d" />
                                </View>
                                <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                    Available Balance
                                </Text>
                            </View>
                            <Text className="text-sm font-bold text-[var(--color-ink)]">
                                ${formatDecimalFixed(wallet.available_balance)}
                            </Text>
                        </View>

                        <DetailRow label="Currency" value={wallet.wallet_currency || 'USD'} />
                        <DetailRow label="Wallet Status" value={wallet.wallet_status || 'ACTIVE'} />
                    </View>
                ) : null}

                {/* Amount */}
                <Controller
                    name="amount"
                    control={control}
                    render={({ field }) => (
                        <CustomInputComponent
                            id="loadCardholderWallet-amount-input"
                            label="Amount (USD)"
                            placeholder="Enter amount to transfer (e.g. 50.00)"
                            keyboardType="decimal-pad"
                            fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                            value={field.value}
                            onChangeText={field.onChange}
                            onBlur={field.onBlur}
                            error={errors.amount?.message}
                        />
                    )}
                />

                {/* Actions */}
                <View className="mt-2 flex-row items-center gap-3 pt-4 pb-2 border-t border-[var(--color-line)]">
                    <View className="flex-1">
                        <CustomButtonComponent
                            id="loadCardholderWallet-cancel-btn"
                            label="Back"
                            variant="outline"
                            onPress={onBack}
                            disabled={isSubmitting}
                        />
                    </View>

                    <View className="flex-1">
                        <CustomButtonComponent
                            id="loadCardholderWallet-submit-btn"
                            variant="navy"
                            onPress={() => void handleSubmit(handleFormSubmit)()}
                            showButtonLoader={isSubmitting}
                        >
                            <View className="flex-row items-center gap-1.5">
                                <ArrowDownToLine size={14} color="#ffffff" />
                                <Text className="text-xs font-semibold text-white">
                                    Load Wallet
                                </Text>
                            </View>
                        </CustomButtonComponent>
                    </View>
                </View>
            </View>
        </KeyboardAwareScrollView>
    );
}

interface CardholderDetailsModalComponentProps {
    isOpen: boolean;
    onClose: () => void;
    cardholder: CardholderItemType | null;
}

type ModalViewMode = 'details' | 'loadWallet' | 'createCard' | 'merchantCategories';

export default function CardholderDetailsModalComponent({
    isOpen,
    onClose,
    cardholder,
}: CardholderDetailsModalComponentProps) {
    const dispatch = useappDispatchType();
    const sessionEmail = useAppSelector(selectEmail);
    const [mode, setMode] = useState<ModalViewMode>('details');

    const userEmail = sessionEmail || cardholder?.email || '';
    const targetCardholderId = cardholder?.cardholder_id;
    const isWalletCardCreationAllowed =
        cardholder?.kyc_status?.toUpperCase() === 'COMPLETED' &&
        cardholder?.status?.toUpperCase() === 'VERIFIED';

    const {
        data: getWalletDetailsData,
        isFetching: getWalletDetailsIsFetching,
        isError: getWalletDetailsIsError,
        error: getWalletDetailsError,
    } = useGetWalletDetailsQuery(
        { email: userEmail, cardholderId: targetCardholderId!, currency: 'USD' },
        { skip: !isOpen || !userEmail || !targetCardholderId }
    );

    const walletDetailsData = getWalletDetailsData?.data as
        | WalletsDetailsResponseDataType
        | undefined;
    const walletList: WalletItemType[] = walletDetailsData?.wallets_details ?? [];
    const usdWallet: WalletItemType | undefined =
        walletList.find((w) => w.wallet_currency?.toUpperCase() === 'USD') ??
        walletList[0];
    const destinationWalletId =
        walletDetailsData?.walletId ||
        (usdWallet as (WalletItemType & { walletId?: string }) | undefined)?.walletId ||
        usdWallet?._id ||
        '';
    const isWalletsDetailsNotFound =
        isNotFoundError(getWalletDetailsIsError, getWalletDetailsError) ||
        (!getWalletDetailsIsFetching && !usdWallet);

    const [triggerCreateWallet, { isLoading: isCreatingWallet }] =
        useCreateWalletMutation();

    const handleClose = () => {
        setMode('details');
        onClose();
    };

    const handleCreateWallet = async () => {
        if (!userEmail || !cardholder?.cardholder_id) {
            dispatch(
                setShowInfoBanner(
                    'Necessary cardholder details not found to create wallet.'
                )
            );
            return;
        }

        try {
            const result = await triggerCreateWallet({
                email: userEmail,
                cardholderId: cardholder.cardholder_id,
                walletDetails: {
                    walletStatus: 'ACTIVE',
                    walletType: 'FIAT',
                    walletCurrency: 'USD',
                },
            }).unwrap();

            ShowInConsole('Create wallet response:', result);

            if (result?.status?.toUpperCase() !== 'SUCCESS') {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to create wallet. Please try again later.',
                });
                return;
            }

            showToastMessage({
                type: 'success',
                text2: 'USD wallet created successfully.',
            });
        } catch (err) {
            ShowInConsole('Create wallet error:', err);
            const errorMessage = extractApiErrorMessage(
                err,
                'Failed to create wallet. Please try again later.'
            );

            if (errorMessage.toLowerCase().includes('wallet already exists')) {
                showToastMessage({
                    type: 'error',
                    text2: 'Wallet already exists.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to create wallet. Please try again later.',
                });
            }
        }
    };

    if (!cardholder) return null;

    const kycStyle = KYC_STATUS_STYLES[cardholder.kyc_status] ?? {
        bg: 'bg-[var(--color-app-subtle)]',
        text: 'text-[var(--color-ink-soft)]',
    };
    const statusStyle = ACCOUNT_STATUS_STYLES[cardholder.status] ?? {
        bg: 'bg-[var(--color-app-subtle)]',
        text: 'text-[var(--color-ink-soft)]',
    };

    const modalTitle =
        mode === 'loadWallet'
            ? 'Load Cardholder Wallet'
            : mode === 'createCard'
            ? 'Create Card'
            : mode === 'merchantCategories'
            ? 'Merchant Categories'
            : 'Cardholder Details';

    return (
        <Modal
            animationType="slide"
            transparent
            visible={isOpen}
            onRequestClose={handleClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                className="flex-1 bg-black/60 justify-end"
            >
                <Pressable
                    className="flex-1"
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close cardholder details modal"
                />

                <View className="w-full h-[92%] rounded-t-3xl border-t border-[var(--color-line)] bg-[var(--color-app-surface)] shadow-2xl overflow-hidden pb-safe-offset-4">
                    {/* Header */}
                    <View className="flex-row items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-app-subtle)] rounded-t-3xl px-6 py-4">
                        <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                            {mode !== 'details' ? (
                                <Pressable
                                    onPress={() =>
                                        setMode(
                                            mode === 'merchantCategories'
                                                ? 'createCard'
                                                : 'details'
                                        )
                                    }
                                    hitSlop={8}
                                    className="h-8 w-8 items-center justify-center rounded-full bg-[var(--color-app-surface)] border border-[var(--color-line)]"
                                >
                                    <ArrowLeft size={16} color="#0c1830" />
                                </Pressable>
                            ) : null}

                            <Text className="text-lg font-bold text-[var(--color-ink)]" numberOfLines={1}>
                                {modalTitle}
                            </Text>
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

                    {mode === 'loadWallet' ? (
                        <LoadCardholderWalletFormContent
                            cardholder={cardholder}
                            wallet={usdWallet ?? null}
                            destinationWalletId={destinationWalletId}
                            onBack={() => setMode('details')}
                            onSuccess={() => setMode('details')}
                        />
                    ) : mode === 'createCard' || mode === 'merchantCategories' ? (
                        <CreateCardFormContent
                            targetEmail={userEmail}
                            targetCardholderId={targetCardholderId}
                            defaultNameOnCard={cardholder.full_name || ''}
                            cardholderSummary={{
                                fullName: cardholder.full_name,
                                email: cardholder.email,
                                cardholderId: cardholder.cardholder_id,
                            }}
                            isCategoryPickerOpen={mode === 'merchantCategories'}
                            onOpenCategoryPicker={() => setMode('merchantCategories')}
                            onCloseCategoryPicker={() => setMode('createCard')}
                            onCancel={() => setMode('details')}
                            onSuccess={() => setMode('details')}
                        />
                    ) : (
                        <>
                            <ScrollView
                                className="flex-1 px-6 py-5"
                                contentContainerStyle={{ paddingBottom: 24 }}
                                showsVerticalScrollIndicator={false}
                            >
                                <View className="flex-col gap-5">
                                    {/* Identity Block */}
                                    <View className="flex-col gap-1">
                                        <Text className="text-xl font-bold text-[var(--color-ink)]">
                                            {cardholder.full_name}
                                        </Text>
                                        <Text className="text-xs text-[var(--color-ink-muted)]">
                                            {cardholder.email}
                                        </Text>
                                    </View>

                                    {/* Status Section */}
                                    <View className="flex-col gap-2.5 pt-4 border-t border-[var(--color-line)]">
                                        <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                            — STATUS
                                        </Text>
                                        <View className="flex-row items-center justify-between">
                                            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                                KYC Status
                                            </Text>
                                            <View className={`rounded-full px-2.5 py-0.5 ${kycStyle.bg}`}>
                                                <Text className={`text-[10px] font-bold uppercase ${kycStyle.text}`}>
                                                    {cardholder.kyc_status}
                                                </Text>
                                            </View>
                                        </View>
                                        <View className="flex-row items-center justify-between">
                                            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                                Account Status
                                            </Text>
                                            <View className={`rounded-full px-2.5 py-0.5 ${statusStyle.bg}`}>
                                                <Text className={`text-[10px] font-bold uppercase ${statusStyle.text}`}>
                                                    {cardholder.status}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>

                                    {/* Personal */}
                                    <CardholderCollapsibleSectionComponent title="— PERSONAL">
                                        <DetailRow label="Full Name" value={cardholder.full_name} />
                                        <DetailRow label="Gender" value={cardholder.gender} />
                                        <DetailRow
                                            label="Date of Birth"
                                            value={formatDob(cardholder.date_of_birth)}
                                        />
                                    </CardholderCollapsibleSectionComponent>

                                    {/* Contact */}
                                    <CardholderCollapsibleSectionComponent title="— CONTACT">
                                        <DetailRow label="Email" value={cardholder.email} />
                                        <DetailRow
                                            label="Phone"
                                            value={`${cardholder.mobile_country_code} ${cardholder.phone_number}`}
                                        />
                                        <DetailRow
                                            label="Country Code"
                                            value={cardholder.mobile_country_name}
                                        />
                                    </CardholderCollapsibleSectionComponent>

                                    {/* Program */}
                                    <CardholderCollapsibleSectionComponent title="— PROGRAM">
                                        <DetailRow label="Business" value={cardholder.business_name} />
                                        <DetailRow label="Program Type" value={cardholder.program_type} />
                                        <DetailRow
                                            label="Cardholder ID"
                                            value={cardholder.cardholder_id}
                                        />
                                    </CardholderCollapsibleSectionComponent>

                                    {/* Security */}
                                    <CardholderCollapsibleSectionComponent title="— SECURITY">
                                        <DetailRow
                                            label="Email Verified"
                                            value={cardholder.is_email_verified === 'Y' ? 'Yes' : 'No'}
                                        />
                                        <DetailRow
                                            label="2FA Enabled"
                                            value={cardholder.is_2fa_enabled === 'Y' ? 'Yes' : 'No'}
                                        />
                                        <DetailRow label="2FA Type" value={cardholder.two_fa_type} />
                                    </CardholderCollapsibleSectionComponent>

                                    {/* USD Wallet Section */}
                                    <CardholderWalletSectionComponent
                                        cardholderId={targetCardholderId}
                                        userEmail={userEmail}
                                    />

                                    {/* Cards List Section */}
                                    <CardholderCardsSectionComponent
                                        cardholderId={targetCardholderId}
                                        userEmail={userEmail}
                                    />
                                </View>
                            </ScrollView>

                            {/* Footer Actions */}
                            {isWalletCardCreationAllowed ? (
                                isWalletsDetailsNotFound ? (
                                    <View className="px-6 py-3 border-t border-[var(--color-line)] bg-[var(--color-app-subtle)]">
                                        <CustomButtonComponent
                                            id="cardholderDetails-createWallet-btn"
                                            label="Create Wallet"
                                            variant="navy"
                                            onPress={() => void handleCreateWallet()}
                                            showButtonLoader={isCreatingWallet}
                                            disabled={isCreatingWallet}
                                        />
                                    </View>
                                ) : usdWallet ? (
                                    <View className="px-6 py-3 border-t border-[var(--color-line)] bg-[var(--color-app-subtle)] flex-row items-center gap-3">
                                        <View className="flex-1">
                                            <CustomButtonComponent
                                                id="cardholderDetails-loadWallet-btn"
                                                variant="outline"
                                                onPress={() => setMode('loadWallet')}
                                            >
                                                <View className="flex-row items-center gap-1.5">
                                                    <ArrowDownToLine size={14} color="#0c1830" />
                                                    <Text className="text-xs font-semibold text-[var(--color-ink)]">
                                                        Load Wallet
                                                    </Text>
                                                </View>
                                            </CustomButtonComponent>
                                        </View>

                                        <View className="flex-1">
                                            <CustomButtonComponent
                                                id="cardholderDetails-createCard-btn"
                                                variant="navy"
                                                onPress={() => setMode('createCard')}
                                            >
                                                <View className="flex-row items-center gap-1.5">
                                                    <Plus size={14} color="#ffffff" />
                                                    <Text className="text-xs font-semibold text-white">
                                                        Create Card
                                                    </Text>
                                                </View>
                                            </CustomButtonComponent>
                                        </View>
                                    </View>
                                ) : null
                            ) : null}
                        </>
                    )}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
