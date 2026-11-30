import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import PaginationBarComponent, {
    type PaginationStateType,
} from '@/components/common/PaginationBarComponent';
import { showToastMessage } from '@/components/common/ToastMessagesComponent';
import type { CardTransactionItemType } from '@/types/cards/cardDetailsTypes';
import {
    formatCurrencyAmount,
    formatDateTime,
    formatTransactionLabel,
    maskTransactionId,
} from '@/utils/formatters';
import * as Clipboard from 'expo-clipboard';
import {
    ChevronRight,
    CreditCard,
    ReceiptText,
    RotateCcw,
    ShoppingBag,
} from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

interface CardTransactionsListComponentProps {
    transactions: CardTransactionItemType[];
    onSelectTransaction: (transaction: CardTransactionItemType) => void;
    cardTransactionsNotFound?: boolean;
    getCardTransactionsIsFetching: boolean;
    totalCount: number;
    pagination: PaginationStateType;
    onPaginationChange: (next: PaginationStateType) => void;
}

const STATUS_BADGE_MAP: Record<string, { bg: string; text: string }> = {
    SUCCESS: { bg: 'bg-[var(--color-status-success-bg)]', text: 'text-[var(--color-status-success)]' },
    COMPLETED: { bg: 'bg-[var(--color-status-success-bg)]', text: 'text-[var(--color-status-success)]' },
    PENDING: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    PROCESSING: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    REVERSED: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    FAILED: { bg: 'bg-[var(--color-status-danger-bg)]', text: 'text-[var(--color-status-danger)]' },
};

const AUTH_BADGE_MAP: Record<string, { bg: string; text: string }> = {
    AUTHORIZED: { bg: 'bg-[var(--color-status-success-bg)]', text: 'text-[var(--color-status-success)]' },
    EXPIRED: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    PENDING: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    REJECTED: { bg: 'bg-[var(--color-status-danger-bg)]', text: 'text-[var(--color-status-danger)]' },
};

export default function CardTransactionsListComponent({
    transactions,
    onSelectTransaction,
    cardTransactionsNotFound = false,
    getCardTransactionsIsFetching,
    totalCount,
    pagination,
    onPaginationChange,
}: CardTransactionsListComponentProps) {
    const handleCopyTxId = async (txId: string) => {
        if (!txId) return;
        await Clipboard.setStringAsync(txId);
        showToastMessage({
            type: 'success',
            text1: 'Transaction ID copied',
            text2: txId,
            visibilityTime: 2000,
        });
    };

    return (
        <View className="w-full flex-col gap-3">
            {getCardTransactionsIsFetching ? (
                <View className="w-full min-h-[180px] items-center justify-center py-8">
                    <CircleFadeLoaderComponent size={32} color="#0c1830" />
                </View>
            ) : cardTransactionsNotFound || transactions.length === 0 ? (
                <View className="w-full min-h-[180px] items-center justify-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-6">
                    <ReceiptText size={30} color="#4a5673" strokeWidth={1.5} />
                    <Text className="mt-3 text-sm font-semibold text-[var(--color-ink)]">
                        No card transactions found
                    </Text>
                    <Text className="mt-1 text-center text-xs leading-5 text-[var(--color-ink-soft)] max-w-[260px]">
                        Transactions made using this card will appear here once activity is available.
                    </Text>
                </View>
            ) : (
                <View className="flex-col gap-2">
                    {transactions.map((transaction) => {
                        const typeKey = (transaction.transaction_type || '').toUpperCase();
                        const statusKey = (transaction.transaction_status || '').toUpperCase();
                        const authKey = (transaction.authorization_status || '').toUpperCase();

                        const statusStyle = STATUS_BADGE_MAP[statusKey] ?? {
                            bg: 'bg-[var(--color-app-subtle)]',
                            text: 'text-[var(--color-ink-soft)]',
                        };
                        const authStyle = AUTH_BADGE_MAP[authKey] ?? {
                            bg: 'bg-[var(--color-app-subtle)]',
                            text: 'text-[var(--color-ink-soft)]',
                        };

                        const isPurchase = typeKey === 'PURCHASE';
                        const isRefund = typeKey === 'REFUND';
                        const Icon = isPurchase ? ShoppingBag : isRefund ? RotateCcw : CreditCard;
                        const iconBg = isPurchase
                            ? 'bg-[var(--color-status-success-bg)]'
                            : isRefund
                            ? 'bg-[var(--color-status-info-bg)]'
                            : 'bg-[var(--color-app-subtle)]';
                        const iconColor = isPurchase ? '#1f8a5b' : isRefund ? '#2a6fdb' : '#4a5673';

                        return (
                            <Pressable
                                key={transaction._id || transaction.transaction_id}
                                onPress={() => onSelectTransaction(transaction)}
                                accessibilityRole="button"
                                className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-3.5 flex-col gap-2.5 active:bg-[var(--color-app-hover)]"
                            >
                                <View className="flex-row items-center justify-between gap-2.5">
                                    <View className="flex-row items-center gap-3 flex-1">
                                        <View className={`h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-line)] ${iconBg}`}>
                                            <Icon size={18} color={iconColor} />
                                        </View>

                                        <View className="flex-1 flex-col">
                                            <Text className="text-xs font-bold text-[var(--color-ink)]">
                                                {formatTransactionLabel(transaction.transaction_type)}
                                            </Text>
                                            <Pressable
                                                onPress={() => void handleCopyTxId(transaction.transaction_id)}
                                                hitSlop={6}
                                            >
                                                <Text className="text-[11px] font-mono text-[var(--color-ink-muted)]">
                                                    {maskTransactionId(transaction.transaction_id)}
                                                </Text>
                                            </Pressable>
                                            <Text className="text-[10px] text-[var(--color-ink-muted)]">
                                                {formatDateTime(transaction.createdAt)}
                                            </Text>
                                        </View>
                                    </View>

                                    <View className="items-end flex-col gap-1">
                                        <View className="flex-row items-center gap-1">
                                            <Text className="text-sm font-bold font-mono text-[var(--color-ink)]">
                                                ${formatCurrencyAmount(transaction.amount)}
                                            </Text>
                                            <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                                {transaction.currency || 'USD'}
                                            </Text>
                                            <ChevronRight size={14} color="#8a93a8" />
                                        </View>
                                    </View>
                                </View>

                                <View className="flex-row items-center justify-end gap-1.5 pt-2 border-t border-[var(--color-line-faint)]">
                                    {transaction.authorization_status ? (
                                        <View className={`rounded-md px-2 py-0.5 ${authStyle.bg}`}>
                                            <Text className={`text-[10px] font-bold uppercase ${authStyle.text}`}>
                                                Auth: {formatTransactionLabel(transaction.authorization_status)}
                                            </Text>
                                        </View>
                                    ) : null}

                                    <View className={`rounded-md px-2 py-0.5 ${statusStyle.bg}`}>
                                        <Text className={`text-[10px] font-bold uppercase ${statusStyle.text}`}>
                                            {formatTransactionLabel(transaction.transaction_status)}
                                        </Text>
                                    </View>
                                </View>
                            </Pressable>
                        );
                    })}
                </View>
            )}

            <PaginationBarComponent
                totalCount={totalCount}
                pagination={pagination}
                onPaginationChange={onPaginationChange}
                pageSizeOptions={[5, 7, 10, 20]}
                idPrefix="cardTransactions"
            />
        </View>
    );
}
