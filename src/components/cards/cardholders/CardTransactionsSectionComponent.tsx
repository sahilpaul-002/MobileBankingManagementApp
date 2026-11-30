import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import type { PaginationStateType } from '@/components/common/PaginationBarComponent';
import { useGetCardTransactionListQuery } from '@/redux/features/card/cardApi';
import type {
    CardTransactionItemType,
    CardTransactionsListResponseDataType,
} from '@/types/cards/cardDetailsTypes';
import { isNotFoundError } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { ReceiptText, RefreshCw } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import CardTransactionDetailsModalComponent from './CardTransactionDetailsModalComponent';
import CardTransactionsListComponent from './CardTransactionsListComponent';

const DEFAULT_PAGINATION: PaginationStateType = {
    pageIndex: 0,
    pageSize: 7,
};

interface CardTransactionsSectionComponentProps {
    cardId: string;
    cardholderId: string;
    userEmail: string;
}

export default function CardTransactionsSectionComponent({
    cardId,
    cardholderId,
    userEmail,
}: CardTransactionsSectionComponentProps) {
    const [pagination, setPagination] = useState<PaginationStateType>(DEFAULT_PAGINATION);
    const [selectedTransaction, setSelectedTransaction] =
        useState<CardTransactionItemType | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    const {
        data: getCardTransactionsData,
        isFetching: getCardTransactionsIsFetching,
        isError: getCardTransactionsIsError,
        error: getCardTransactionsError,
        refetch: refetchCardTransactions,
    } = useGetCardTransactionListQuery(
        {
            email: userEmail,
            cardholderId,
            cardId,
            pageNumber: pagination.pageIndex + 1,
            pageSize: pagination.pageSize,
        },
        { skip: !userEmail || !cardholderId || !cardId }
    );

    const cardTransactionsResponseData = getCardTransactionsData?.data as
        | CardTransactionsListResponseDataType
        | undefined;
    const cardTransactionsList =
        (cardTransactionsResponseData?.transactions as CardTransactionItemType[] | undefined) ??
        [];
    const totalTransactionsCount =
        cardTransactionsResponseData?.pagination?.total_records ??
        cardTransactionsList.length ??
        0;
    const isCardTransactionsNotFound = isNotFoundError(
        getCardTransactionsIsError,
        getCardTransactionsError
    );

    useEffect(() => {
        if (cardTransactionsResponseData) {
            ShowInConsole(
                `Card - ${cardId} Transactions List`,
                cardTransactionsResponseData
            );
        }
    }, [cardId, cardTransactionsResponseData]);

    return (
        <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-4 shadow-xs flex-col gap-4">
            {/* Header */}
            <View className="flex-row items-center justify-between gap-2">
                <View className="flex-row items-center gap-2.5 flex-1">
                    <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-2">
                        <ReceiptText size={18} color="#d49a4d" />
                    </View>
                    <View className="flex-1">
                        <Text className="text-sm font-bold text-[var(--color-ink)]">
                            Card Transactions
                        </Text>
                        <Text className="text-[11px] text-[var(--color-ink-muted)]">
                            Purchases, authorizations &amp; settlements
                        </Text>
                    </View>
                </View>

                <View className="flex-row items-center gap-2">
                    {totalTransactionsCount > 0 ? (
                        <View className="rounded-full border border-[var(--color-line)] bg-[var(--color-app-subtle)] px-2.5 py-1">
                            <Text className="text-[11px] font-semibold text-[var(--color-ink-soft)]">
                                {totalTransactionsCount}{' '}
                                {totalTransactionsCount === 1 ? 'Record' : 'Records'}
                            </Text>
                        </View>
                    ) : null}

                    <View className="w-9">
                        <CustomButtonComponent
                            id="cardTransactionsSection-refresh-btn"
                            variant="outline"
                            buttonClassName="h-9 w-9 px-0 py-0 rounded-xl"
                            onPress={() => void refetchCardTransactions()}
                            disabled={getCardTransactionsIsFetching}
                            accessibilityLabel="Refresh card transactions"
                        >
                            <RefreshCw size={15} color="#0c1830" />
                        </CustomButtonComponent>
                    </View>
                </View>
            </View>

            <CardTransactionsListComponent
                transactions={cardTransactionsList}
                onSelectTransaction={(tx) => {
                    setSelectedTransaction(tx);
                    setIsDetailsOpen(true);
                }}
                cardTransactionsNotFound={isCardTransactionsNotFound}
                getCardTransactionsIsFetching={getCardTransactionsIsFetching}
                totalCount={totalTransactionsCount}
                pagination={pagination}
                onPaginationChange={setPagination}
            />

            <CardTransactionDetailsModalComponent
                isOpen={isDetailsOpen}
                onClose={() => {
                    setIsDetailsOpen(false);
                    setSelectedTransaction(null);
                }}
                transaction={selectedTransaction}
            />
        </View>
    );
}
