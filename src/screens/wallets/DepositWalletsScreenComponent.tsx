import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import CreateWalletModalComponent from '@/components/wallets/depositWallets/CreateWalletModalComponent';
import DepositWalletsListComponent from '@/components/wallets/depositWallets/DepositWalletsListComponent';
import WalletDetailsModalComponent from '@/components/wallets/depositWallets/WalletDetailsModalComponent';
import { useGetWalletDetailsQuery } from '@/redux/features/wallet/walletApis';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectIsLoggingOut } from '@/redux/slice/appSession/appSessionSlice';
import {
    selectCardholderId,
    selectEmail,
    selectIsAdmin,
    selectIsMasterAdmin,
    selectUserId,
} from '@/redux/slice/user/userSlice';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import type { WalletItemType, WalletsDetailsResponseDataType } from '@/types/wallets/depositWalletsTypes';
import { isNotFoundError } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { Plus } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

const ALL_WALLET_COMBINATIONS: { wallet_type: string; wallet_currency: string }[] = [
    { wallet_type: 'FIAT', wallet_currency: 'USD' },
    { wallet_type: 'FIAT', wallet_currency: 'SGD' },
    { wallet_type: 'FIAT', wallet_currency: 'EUR' },
    { wallet_type: 'CRYPTO', wallet_currency: 'USDT' },
    { wallet_type: 'CRYPTO', wallet_currency: 'USDC' },
];

export default function DepositWalletsScreenComponent() {
    const dispatch = useappDispatchType();

    const isAdmin = useAppSelector(selectIsAdmin);
    const isMasterAdmin = useAppSelector(selectIsMasterAdmin);
    const canAccessAddWallet = isAdmin || isMasterAdmin;
    const canAccessLoadWallet = isAdmin || isMasterAdmin;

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
        data: getWalletsDetailsData,
        isLoading: getWalletsDetailsIsLoading,
        isFetching: getWalletsDetailsIsFetching,
        isError: getWalletsDetailsIsError,
        error: getWalletsDetailsError,
        refetch: refetchWalletsDetails,
    } = useGetWalletDetailsQuery(
        { email: userEmail!, cardholderId: userCardholderId! },
        { skip: !userEmail || !userCardholderId || isLoggingOut }
    );

    const userWalletsDetails = getWalletsDetailsData?.data as
        | WalletsDetailsResponseDataType
        | undefined;
    const userWalletsList = userWalletsDetails?.wallets_details ?? [];
    const isWalletsDetailsNotFound = isNotFoundError(
        getWalletsDetailsIsError,
        getWalletsDetailsError
    );

    useEffect(() => {
        if (userWalletsDetails) {
            ShowInConsole('User wallets details', userWalletsDetails);
        }
    }, [userWalletsDetails]);

    const [selectedWallet, setSelectedWallet] = useState<WalletItemType | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [isCreateWalletOpen, setIsCreateWalletOpen] = useState(false);

    const handleSelectWallet = (wallet: WalletItemType) => {
        setSelectedWallet(wallet);
        setIsDetailsOpen(true);
    };

    const handleCloseDetails = () => {
        setIsDetailsOpen(false);
        setSelectedWallet(null);
    };

    const handleCreateWalletSuccess = () => {
        setTimeout(() => {
            setIsCreateWalletOpen(false);
        }, 600);
    };

    const allWalletsCreated = ALL_WALLET_COMBINATIONS.every((combo) =>
        userWalletsList.some(
            (w) =>
                w.wallet_type === combo.wallet_type &&
                w.wallet_currency === combo.wallet_currency
        )
    );

    const [refreshing, setRefreshing] = useState(false);
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await refetchWalletsDetails();
        } catch {
            // Handled by RTK Query
        } finally {
            setRefreshing(false);
        }
    }, [refetchWalletsDetails]);

    const showPageLoader =
        !refreshing &&
        (getWalletsDetailsIsLoading ||
            (getWalletsDetailsIsFetching &&
                !userWalletsDetails &&
                !isWalletsDetailsNotFound));

    if (isLoggingOut) {
        return <View className="flex-1 w-full bg-[var(--color-app)]" />;
    }

    return (
        <View className="flex-1 w-full bg-[var(--color-app)]">
            <ScrollView
                className="flex-1 w-full px-4 py-4"
                contentContainerStyle={{ paddingBottom: 40 }}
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
                <View className="mb-4 flex-row items-center justify-between gap-3">
                    <View className="flex-1">
                        <Text className="text-xl font-bold tracking-tight text-[var(--color-ink)]">
                            Deposit Wallets
                        </Text>
                        <Text className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                            Manage fiat and crypto treasury wallets
                        </Text>
                    </View>

                    {canAccessAddWallet && !allWalletsCreated ? (
                        <View className="w-32">
                            <CustomButtonComponent
                                id="depositWalletsPage-addWallet-btn"
                                variant="navy"
                                onPress={() => setIsCreateWalletOpen(true)}
                            >
                                <View className="flex-row items-center gap-1.5">
                                    <Plus size={14} color="#ffffff" />
                                    <Text className="text-xs font-semibold text-white">
                                        Add Wallet
                                    </Text>
                                </View>
                            </CustomButtonComponent>
                        </View>
                    ) : null}
                </View>

                {showPageLoader ? (
                    <View className="w-full min-h-[280px] items-center justify-center">
                        <CircleFadeLoaderComponent size={40} color="#d49a4d" />
                    </View>
                ) : (
                    <DepositWalletsListComponent
                        wallets={userWalletsList}
                        onSelectWallet={handleSelectWallet}
                        selectedWalletId={selectedWallet?._id ?? null}
                        walletsDetailsNotFound={isWalletsDetailsNotFound}
                        getWalletsDetailsIsFetching={
                            !refreshing && getWalletsDetailsIsFetching
                        }
                    />
                )}
            </ScrollView>

            <WalletDetailsModalComponent
                isOpen={isDetailsOpen}
                onClose={handleCloseDetails}
                wallet={selectedWallet}
                walletIdFromApi={userWalletsDetails?.walletId ?? null}
                canAccessLoadWallet={canAccessLoadWallet}
            />

            <CreateWalletModalComponent
                isOpen={isCreateWalletOpen}
                onClose={() => setIsCreateWalletOpen(false)}
                onSuccess={handleCreateWalletSuccess}
            />
        </View>
    );
}
