import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import { useGetWalletDetailsQuery } from '@/redux/features/wallet/walletApis';
import { useappDispatchType } from '@/redux/hooks/reduxHooks';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import type {
    WalletItemType,
    WalletsDetailsResponseDataType,
} from '@/types/cards/cardholderTypes';
import { formatDecimalFixed, isNotFoundError } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { DollarSign, Wallet } from 'lucide-react-native';
import { useEffect } from 'react';
import { Text, View } from 'react-native';

interface CardholderWalletSectionComponentProps {
    cardholderId: string | null | undefined;
    userEmail: string;
}

function formatUsdAmount(amountStr?: string, currency = 'USD'): string {
    if (!amountStr) return '$0.00';
    const num = Number.parseFloat(amountStr);
    if (Number.isNaN(num)) return `$${amountStr}`;
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency === 'USD' ? 'USD' : currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 4,
    }).format(num);
}

export default function CardholderWalletSectionComponent({
    cardholderId,
    userEmail,
}: CardholderWalletSectionComponentProps) {
    const dispatch = useappDispatchType();

    useEffect(() => {
        if (!cardholderId) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary cardholder(cardholder_id) details not present.'
                )
            );
        }
    }, [cardholderId, dispatch]);

    const {
        data: getWalletDetailsData,
        isLoading: getWalletDetailsIsLoading,
        isFetching: getWalletDetailsIsFetching,
        isError: getWalletDetailsIsError,
        error: getWalletDetailsError,
    } = useGetWalletDetailsQuery(
        { email: userEmail, cardholderId: cardholderId!, currency: 'USD' },
        { skip: !userEmail || !cardholderId }
    );

    const walletDetailsData = getWalletDetailsData?.data as
        | WalletsDetailsResponseDataType
        | undefined;
    const walletList: WalletItemType[] = walletDetailsData?.wallets_details ?? [];
    const usdWallet: WalletItemType | undefined =
        walletList.find((w) => w.wallet_currency?.toUpperCase() === 'USD') ??
        walletList[0];

    const isWalletsDetailsNotFound = isNotFoundError(
        getWalletDetailsIsError,
        getWalletDetailsError
    );

    useEffect(() => {
        if (walletDetailsData) {
            ShowInConsole(
                `Cardholder - ${cardholderId} USD Wallet Details`,
                walletDetailsData
            );
        }
    }, [cardholderId, walletDetailsData]);

    const isFetching = getWalletDetailsIsLoading || getWalletDetailsIsFetching;

    return (
        <View className="flex-col gap-3 pt-4 border-t border-[var(--color-line)]">
            <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                    — USD WALLET
                </Text>

                {usdWallet?.wallet_status ? (
                    <View
                        className={`rounded-full px-2.5 py-0.5 ${
                            usdWallet.wallet_status === 'ACTIVE'
                                ? 'bg-[var(--color-status-success-bg)]'
                                : 'bg-[var(--color-app-subtle)]'
                        }`}
                    >
                        <Text
                            className={`text-[10px] font-bold uppercase ${
                                usdWallet.wallet_status === 'ACTIVE'
                                    ? 'text-[var(--color-status-success)]'
                                    : 'text-[var(--color-ink-soft)]'
                            }`}
                        >
                            {usdWallet.wallet_status}
                        </Text>
                    </View>
                ) : null}
            </View>

            {isFetching ? (
                <View className="min-h-[110px] items-center justify-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4">
                    <CircleFadeLoaderComponent size={28} color="#0c1830" containerClassName="py-2 items-center justify-center" />
                </View>
            ) : isWalletsDetailsNotFound || !usdWallet ? (
                <View className="min-h-[90px] items-center justify-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4">
                    <Wallet size={20} color="#8a93a8" strokeWidth={1.5} />
                    <Text className="mt-2 text-xs font-semibold text-[var(--color-ink)]">
                        No USD wallet found
                    </Text>
                    <Text className="mt-0.5 text-center text-[11px] text-[var(--color-ink-muted)]">
                        USD wallet has not been provisioned for this cardholder yet.
                    </Text>
                </View>
            ) : (
                <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-3">
                    <View className="flex-row items-center gap-2.5 pb-3 border-b border-[var(--color-line)]">
                        <View className="rounded-lg bg-[var(--color-navy)] p-2">
                            <DollarSign size={16} color="#d49a4d" />
                        </View>
                        <View className="flex-col">
                            <Text className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                                Available Balance
                            </Text>
                            <Text className="text-base font-bold text-[var(--color-ink)]">
                                {formatUsdAmount(
                                    usdWallet.available_balance?.$numberDecimal,
                                    usdWallet.wallet_currency
                                )}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-col gap-2">
                        <View className="flex-row items-center justify-between">
                            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                Wallet Type
                            </Text>
                            <Text className="text-xs font-semibold text-[var(--color-ink)]">
                                {usdWallet.wallet_type || 'FIAT'}
                            </Text>
                        </View>

                        <View className="flex-row items-center justify-between">
                            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                Currency
                            </Text>
                            <Text className="text-xs font-semibold text-[var(--color-ink)]">
                                {usdWallet.wallet_currency || 'USD'}
                            </Text>
                        </View>

                        <View className="flex-row items-center justify-between">
                            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                Account Balance
                            </Text>
                            <Text className="text-xs font-semibold text-[var(--color-ink)]">
                                ${formatDecimalFixed(usdWallet.account_balance)}
                            </Text>
                        </View>

                        <View className="flex-row items-center justify-between">
                            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                Available Balance
                            </Text>
                            <Text className="text-xs font-semibold text-[var(--color-status-success)]">
                                ${formatDecimalFixed(usdWallet.available_balance)}
                            </Text>
                        </View>
                    </View>
                </View>
            )}
        </View>
    );
}
