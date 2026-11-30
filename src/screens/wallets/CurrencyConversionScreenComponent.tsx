import AdminAccessRequiredComponent from '@/components/common/AdminAccessRequiredComponent';
import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import { showToastMessage } from '@/components/common/ToastMessagesComponent';
import ConversionConfirmationStepComponent from '@/components/wallets/currencyConversion/ConversionConfirmationStepComponent';
import ConversionDetailsStepComponent, {
    type ConversionFormData,
} from '@/components/wallets/currencyConversion/ConversionDetailsStepComponent';
import ConversionQuoteSummaryCardComponent from '@/components/wallets/currencyConversion/ConversionQuoteSummaryCardComponent';
import CurrencyConversionStepperComponent from '@/components/wallets/currencyConversion/CurrencyConversionStepperComponent';
import ReviewConversionStepComponent from '@/components/wallets/currencyConversion/ReviewConversionStepComponent';
import {
    useCreateCurrencyConversionQuoteMutation,
    useExecuteCurrencyConversionQuoteMutation,
    useGetAllWalletBalancesQuery,
} from '@/redux/features/wallet/walletApis';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectIsLoggingOut } from '@/redux/slice/appSession/appSessionSlice';
import {
    selectCardholderId,
    selectEmail,
    selectIsAdmin,
    selectIsMasterAdmin,
    selectUserId,
    setWalletId,
} from '@/redux/slice/user/userSlice';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import { ROUTE_NAMES } from '@/routes/routeNames';
import type {
    AllWalletBalancesResponseDataType,
    CurrencyConversionQuoteDataType,
    ExecuteConversionDataType,
    WalletBalanceItemType,
} from '@/types/wallets/currencyConversionTypes';
import { extractApiErrorMessage, isNotFoundError } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

export default function CurrencyConversionScreenComponent() {
    const dispatch = useappDispatchType();

    const isAdmin = useAppSelector(selectIsAdmin);
    const isMasterAdmin = useAppSelector(selectIsMasterAdmin);
    const isAuthorizedAdmin = isAdmin || isMasterAdmin;

    const userEmail = useAppSelector(selectEmail);
    const userId = useAppSelector(selectUserId);
    const userCardholderId = useAppSelector(selectCardholderId);
    const isLoggingOut = useAppSelector(selectIsLoggingOut);

    useEffect(() => {
        if (!isLoggingOut && (!userEmail || !userId || !userCardholderId)) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary user details not present in session. Please re-login.'
                )
            );
        }
    }, [dispatch, isLoggingOut, userEmail, userId, userCardholderId]);

    const {
        data: getAllWalletsBalancesData,
        isLoading: getAllWalletsBalancesIsLoading,
        isError: getAllWalletsBalancesIsError,
        error: getAllWalletsBalancesError,
        isSuccess: getAllWalletsBalancesIsSuccess,
        refetch: refetchGetAllWalletsBalances,
    } = useGetAllWalletBalancesQuery(
        { email: userEmail!, cardholderId: userCardholderId! },
        {
            skip:
                !userEmail ||
                !userCardholderId ||
                !isAuthorizedAdmin ||
                isLoggingOut,
        }
    );

    const userAllWalletsBalances = getAllWalletsBalancesData?.data as
        | AllWalletBalancesResponseDataType
        | undefined;
    const fetchedWalletId = userAllWalletsBalances?.walletId ?? null;
    const userWalletsBalancesList =
        (userAllWalletsBalances?.wallets_details as WalletBalanceItemType[] | undefined) ??
        [];

    useEffect(() => {
        if (!getAllWalletsBalancesIsSuccess || isLoggingOut) return;
        if (fetchedWalletId) {
            void AsyncStorage.setItem('userWalletId', fetchedWalletId);
            dispatch(setWalletId(fetchedWalletId));
        }
    }, [getAllWalletsBalancesIsSuccess, fetchedWalletId, dispatch, isLoggingOut]);

    const isAllWalletsBalancesNotFound = isNotFoundError(
        getAllWalletsBalancesIsError,
        getAllWalletsBalancesError
    );

    useEffect(() => {
        if (userAllWalletsBalances) {
            ShowInConsole(
                'User All Wallets Balances details',
                userAllWalletsBalances
            );
        }
    }, [userAllWalletsBalances]);

    const [
        triggerCreateCurrencyConversionQuote,
        { isLoading: createCurrencyConversionQuoteIsLoading },
    ] = useCreateCurrencyConversionQuoteMutation();
    const [
        triggerExecuteCurrencyConversionQuote,
        { isLoading: executeCurrencyConversionQuoteIsLoading },
    ] = useExecuteCurrencyConversionQuoteMutation();

    const [currentStep, setCurrentStep] = useState<number>(1);
    const [savedFormData, setSavedFormData] = useState<ConversionFormData | null>(null);
    const [activeQuote, setActiveQuote] =
        useState<CurrencyConversionQuoteDataType | null>(null);
    const [executionResult, setExecutionResult] =
        useState<ExecuteConversionDataType | null>(null);

    const handleGenerateQuote = async (formData: ConversionFormData) => {
        setSavedFormData(formData);

        try {
            const result = await triggerCreateCurrencyConversionQuote({
                email: userEmail!,
                bodyPayload: {
                    cardholderId: userCardholderId!,
                    sourceWalletCurrency: formData.source_currency as
                        | 'USD'
                        | 'SGD'
                        | 'EUR'
                        | 'USDT'
                        | 'USDC',
                    distinatinWalletCurrency: formData.destination_currency as
                        | 'USD'
                        | 'SGD'
                        | 'EUR'
                        | 'USDT'
                        | 'USDC',
                    amount: formData.amount,
                },
            }).unwrap();

            if (result?.status?.toUpperCase() !== 'SUCCESS') {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to generate currency conversion quote. Please try again later.',
                });
                return;
            }

            setActiveQuote(
                (result?.data as CurrencyConversionQuoteDataType) ?? null
            );
            showToastMessage({
                type: 'success',
                text2: 'Conversion quote generated successfully.',
            });
        } catch (err) {
            ShowInConsole('Create currency conversion quote error:', err);
            const errorMessage = extractApiErrorMessage(
                err,
                'Failed to generate currency conversion quote. Please try again later.'
            );
            const normalized = errorMessage.toLowerCase();

            if (
                normalized.includes('insufficient available') &&
                normalized.includes('wallet balance')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: `${errorMessage}. Please try a different wallet or add funds in the wallet.`,
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to generate currency conversion quote. Please try again later.',
                });
            }
        }
    };

    const handleResetQuote = () => {
        setActiveQuote(null);
    };

    const handleContinueStep1 = () => {
        if (!activeQuote) {
            showToastMessage({
                type: 'error',
                text2: 'Please generate a quote before continuing.',
            });
            return;
        }
        setCurrentStep(2);
    };

    const handleBackStep2 = () => {
        setCurrentStep(1);
    };

    const handleExecuteConversion = async () => {
        if (!activeQuote) return;

        try {
            const result = await triggerExecuteCurrencyConversionQuote({
                email: userEmail!,
                bodyPayload: {
                    quoteId: activeQuote.quote_id,
                    cardholderId: userCardholderId!,
                },
            }).unwrap();

            if (result?.status?.toUpperCase() !== 'SUCCESS') {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to execute currency conversion quote. Please try again later.',
                });
                return;
            }

            setExecutionResult(
                (result?.data as ExecuteConversionDataType) ?? null
            );
            setCurrentStep(3);
            showToastMessage({
                type: 'success',
                text2: 'Currency conversion quote executed successfully!',
            });
        } catch (err) {
            ShowInConsole('Execute currency conversion quote error:', err);
            const errorMessage = extractApiErrorMessage(
                err,
                'Failed to execute currency conversion quote. Please try again later.'
            );

            if (
                errorMessage
                    .toLowerCase()
                    .includes('currency conversion quote has expired')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: 'Currency conversion quote has expired. Please generate a new quote and try again.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to execute currency conversion quote. Please try again later.',
                });
            }
        }
    };

    const handleConvertAnother = () => {
        setSavedFormData(null);
        setActiveQuote(null);
        setExecutionResult(null);
        setCurrentStep(1);
    };

    const [refreshing, setRefreshing] = useState(false);
    const onRefresh = useCallback(async () => {
        if (!isAuthorizedAdmin) return;
        setRefreshing(true);
        try {
            await refetchGetAllWalletsBalances();
        } catch {
            // Handled
        } finally {
            setRefreshing(false);
        }
    }, [isAuthorizedAdmin, refetchGetAllWalletsBalances]);

    if (isLoggingOut) {
        return <View className="flex-1 w-full bg-[var(--color-app)]" />;
    }

    if (!isAuthorizedAdmin) {
        return (
            <AdminAccessRequiredComponent
                description="Currency conversion between treasury wallets is restricted to users with administrator privileges."
                buttonLabel="Go to Deposit Wallets"
                redirectHref={ROUTE_NAMES.WALLETS.DEPOSIT}
                testId="conversion-restricted-back-btn"
            />
        );
    }

    return (
        <View className="flex-1 w-full bg-[var(--color-app)]">
            <KeyboardAwareScrollView
                bottomOffset={60}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                className="flex-1 w-full px-4 py-4"
                contentContainerStyle={{ paddingBottom: 48 }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#d49a4d"
                        colors={['#d49a4d', '#0c1830']}
                    />
                }
            >
                {/* Header */}
                <View className="mb-3">
                    <Text className="text-xl font-bold tracking-tight text-[var(--color-ink)]">
                        Currency Conversion
                    </Text>
                    <Text className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                        Convert between your wallet balances instantly
                    </Text>
                </View>

                {getAllWalletsBalancesIsLoading && !refreshing ? (
                    <View className="w-full min-h-[280px] items-center justify-center">
                        <CircleFadeLoaderComponent size={40} color="#d49a4d" />
                    </View>
                ) : (
                    <View className="w-full flex-col gap-4">
                        <CurrencyConversionStepperComponent currentStep={currentStep} />

                        {currentStep < 3 ? (
                            <View className="w-full flex-col gap-4">
                                {currentStep === 1 ? (
                                    <ConversionDetailsStepComponent
                                        wallets={userWalletsBalancesList}
                                        walletsBalancesListNotFound={isAllWalletsBalancesNotFound}
                                        initialValues={savedFormData}
                                        quote={activeQuote}
                                        isQuoteLoading={createCurrencyConversionQuoteIsLoading}
                                        onGenerateQuote={handleGenerateQuote}
                                        onResetQuote={handleResetQuote}
                                        onContinue={handleContinueStep1}
                                    />
                                ) : activeQuote ? (
                                    <ReviewConversionStepComponent
                                        quote={activeQuote}
                                        isExecuting={executeCurrencyConversionQuoteIsLoading}
                                        onBack={handleBackStep2}
                                        onExecute={() => void handleExecuteConversion()}
                                    />
                                ) : null}

                                <ConversionQuoteSummaryCardComponent
                                    quote={activeQuote}
                                    isLoading={createCurrencyConversionQuoteIsLoading}
                                />
                            </View>
                        ) : executionResult ? (
                            <ConversionConfirmationStepComponent
                                result={executionResult}
                                onConvertAnother={handleConvertAnother}
                            />
                        ) : null}
                    </View>
                )}
            </KeyboardAwareScrollView>
        </View>
    );
}
