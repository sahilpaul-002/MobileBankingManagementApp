import type { DateRange } from '@/components/common/CustomDateRangeFilterComponent';
import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import type { PaginationStateType } from '@/components/common/PaginationBarComponent';
import WalletStatementsFilterComponent from '@/components/wallets/walletStatements/WalletStatementsFilterComponent';
import WalletStatementsListComponent from '@/components/wallets/walletStatements/WalletStatementsListComponent';
import WalletTransactionDetailsModalComponent from '@/components/wallets/walletStatements/WalletTransactionDetailsModalComponent';
import {
    useGetAllWalletBalancesQuery,
    useGetWalletTransactionsQuery,
} from '@/redux/features/wallet/walletApis';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectIsLoggingOut } from '@/redux/slice/appSession/appSessionSlice';
import {
    selectCardholderId,
    selectEmail,
    selectUserId,
    selectWalletId,
    setWalletId,
} from '@/redux/slice/user/userSlice';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import type { AllWalletBalancesResponseDataType } from '@/types/wallets/currencyConversionTypes';
import type {
    WalletTransactionItemType,
    WalletTransactionsListResponseDataType,
} from '@/types/wallets/walletTransactionsTypes';
import { isNotFoundError } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

const DEFAULT_PAGINATION: PaginationStateType = {
    pageIndex: 0,
    pageSize: 7,
};

export default function WalletsStatementsScreenComponent() {
    const dispatch = useappDispatchType();

    const userEmail = useAppSelector(selectEmail);
    const userId = useAppSelector(selectUserId);
    const userCardholderId = useAppSelector(selectCardholderId);
    const userWalletId = useAppSelector(selectWalletId);
    const isLoggingOut = useAppSelector(selectIsLoggingOut);

    // Fallback fetch walletId if Redux doesn't have it yet
    const { data: balancesData } = useGetAllWalletBalancesQuery(
        { email: userEmail!, cardholderId: userCardholderId! },
        { skip: !userEmail || !userCardholderId || !!userWalletId || isLoggingOut }
    );
    const fetchedWalletId = (
        balancesData?.data as AllWalletBalancesResponseDataType | undefined
    )?.walletId;
    const activeWalletId = userWalletId || fetchedWalletId || null;

    useEffect(() => {
        if (fetchedWalletId && !userWalletId && !isLoggingOut) {
            void AsyncStorage.setItem('userWalletId', fetchedWalletId);
            dispatch(setWalletId(fetchedWalletId));
        }
    }, [fetchedWalletId, userWalletId, dispatch, isLoggingOut]);

    useEffect(() => {
        if (!isLoggingOut && (!userEmail || !userId || !userCardholderId)) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary user details not present in session. Please re-login.'
                )
            );
        }
    }, [dispatch, isLoggingOut, userEmail, userId, userCardholderId]);

    const [pagination, setPagination] = useState<PaginationStateType>(DEFAULT_PAGINATION);
    const [dateRange, setDateRange] = useState<DateRange>({ fromDate: '', toDate: '' });

    const {
        data: getWalletTransactionsData,
        isLoading: getWalletTransactionsIsLoading,
        isFetching: getWalletTransactionsIsFetching,
        isError: getWalletTransactionsIsError,
        error: getWalletTransactionsError,
        refetch: refetchWalletTransactions,
    } = useGetWalletTransactionsQuery(
        {
            email: userEmail!,
            cardholderId: userCardholderId!,
            walletId: activeWalletId!,
            pageNumber: pagination.pageIndex + 1,
            pageSize: pagination.pageSize,
            ...(dateRange.fromDate && { from_date: dateRange.fromDate }),
            ...(dateRange.toDate && { to_date: dateRange.toDate }),
        },
        { skip: !userEmail || !userCardholderId || !activeWalletId || isLoggingOut }
    );

    const userWalletTransactions = getWalletTransactionsData?.data as
        | WalletTransactionsListResponseDataType
        | undefined;
    const transactionsList = useMemo(
        () => userWalletTransactions?.transactions ?? [],
        [userWalletTransactions?.transactions]
    );
    const totalTransactionCount =
        userWalletTransactions?.pagination?.total_records ?? 0;
    const isWalletTransactionsNotFound = isNotFoundError(
        getWalletTransactionsIsError,
        getWalletTransactionsError
    );

    useEffect(() => {
        if (userWalletTransactions) {
            ShowInConsole('User Wallets Transactions', userWalletTransactions);
        }
    }, [userWalletTransactions]);

    const [selectedTransaction, setSelectedTransaction] =
        useState<WalletTransactionItemType | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedType, setSelectedType] = useState('ALL');
    const [sortDescending, setSortDescending] = useState(true);

    const filteredTransactions = useMemo(() => {
        const sorted = [...transactionsList].sort((a, b) => {
            const diff =
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            return sortDescending ? diff : -diff;
        });

        return sorted.filter((item) => {
            if (
                selectedType !== 'ALL' &&
                (item.transaction_type || '').toUpperCase() !== selectedType
            ) {
                return false;
            }

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const currencyMatch = item.wallet_details.wallet_currency
                    .toLowerCase()
                    .includes(q);
                const typeMatch = item.transaction_type.toLowerCase().includes(q);
                const remarksMatch = (item.remarks || '').toLowerCase().includes(q);
                const walletTypeMatch = item.wallet_details.wallet_type
                    .toLowerCase()
                    .includes(q);
                return currencyMatch || typeMatch || remarksMatch || walletTypeMatch;
            }

            return true;
        });
    }, [transactionsList, searchQuery, selectedType, sortDescending]);

    const handleSelectTransaction = (item: WalletTransactionItemType) => {
        setSelectedTransaction(item);
        setIsDetailsOpen(true);
    };

    const handleCloseDetails = () => {
        setIsDetailsOpen(false);
        setSelectedTransaction(null);
    };

    const handleDateRangeApply = (range: DateRange) => {
        setDateRange(range);
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    };

    const handleDateRangeClear = () => {
        setDateRange({ fromDate: '', toDate: '' });
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    };

    const [refreshing, setRefreshing] = useState(false);
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await refetchWalletTransactions();
        } catch {
            // Handled by RTK Query
        } finally {
            setRefreshing(false);
        }
    }, [refetchWalletTransactions]);

    const showPageLoader =
        !refreshing &&
        (getWalletTransactionsIsLoading ||
            (getWalletTransactionsIsFetching &&
                !userWalletTransactions &&
                !isWalletTransactionsNotFound));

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
                <View className="mb-4">
                    <Text className="text-xl font-bold tracking-tight text-[var(--color-ink)]">
                        Wallet Statements
                    </Text>
                    <Text className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                        Review deposits, withdrawals, and balance movements
                    </Text>
                </View>

                {showPageLoader ? (
                    <View className="w-full min-h-[280px] items-center justify-center">
                        <CircleFadeLoaderComponent size={40} color="#d49a4d" />
                    </View>
                ) : (
                    <View className="w-full flex-col gap-4">
                        <WalletStatementsFilterComponent
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            selectedType={selectedType}
                            onTypeChange={setSelectedType}
                            dateRange={dateRange}
                            onDateRangeApply={handleDateRangeApply}
                            onDateRangeClear={handleDateRangeClear}
                            onRefresh={() => void refetchWalletTransactions()}
                            isRefreshing={getWalletTransactionsIsFetching}
                        />

                        <WalletStatementsListComponent
                            transactions={filteredTransactions}
                            onSelectTransaction={handleSelectTransaction}
                            walletTransactionsNotFound={isWalletTransactionsNotFound}
                            getWalletTransactionsIsFetching={
                                !refreshing && getWalletTransactionsIsFetching
                            }
                            totalCount={totalTransactionCount}
                            pagination={pagination}
                            onPaginationChange={setPagination}
                            sortDescending={sortDescending}
                            onToggleSort={() => setSortDescending((prev) => !prev)}
                        />
                    </View>
                )}
            </ScrollView>

            <WalletTransactionDetailsModalComponent
                isOpen={isDetailsOpen}
                onClose={handleCloseDetails}
                transaction={selectedTransaction}
            />
        </View>
    );
}
