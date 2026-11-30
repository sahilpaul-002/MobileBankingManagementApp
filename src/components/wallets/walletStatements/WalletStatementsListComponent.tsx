import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import PaginationBarComponent, {
    type PaginationStateType,
} from '@/components/common/PaginationBarComponent';
import type { WalletTransactionItemType } from '@/types/wallets/walletTransactionsTypes';
import {
    formatDateTime,
    formatDecimalFixed,
    maskTransactionId,
} from '@/utils/formatters';
import { ArrowUpDown, ChevronRight, ReceiptText } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

function TypeBadge({ type }: { type: string }) {
    const upper = (type || '').trim().toUpperCase();
    let badgeStyle = 'bg-[var(--color-app-subtle)]';
    let dotStyle = 'bg-[var(--color-ink-muted)]';
    let textStyle = 'text-[var(--color-ink-soft)]';

    if (upper === 'LOAD') {
        badgeStyle = 'bg-[var(--color-status-success-bg)]';
        dotStyle = 'bg-[var(--color-status-success)]';
        textStyle = 'text-[var(--color-status-success)]';
    } else if (upper === 'WITHDRAW') {
        badgeStyle = 'bg-[var(--color-status-danger-bg)]';
        dotStyle = 'bg-[var(--color-status-danger)]';
        textStyle = 'text-[var(--color-status-danger)]';
    } else if (upper === 'RELEASE') {
        badgeStyle = 'bg-[var(--color-status-warning-bg)]';
        dotStyle = 'bg-[var(--color-status-warning)]';
        textStyle = 'text-[var(--color-status-warning)]';
    }

    return (
        <View className={`flex-row items-center gap-1.5 rounded-full px-2.5 py-0.5 ${badgeStyle}`}>
            <View className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
            <Text className={`text-[10px] font-bold uppercase ${textStyle}`}>{upper}</Text>
        </View>
    );
}

function StatusBadge({ status }: { status: string }) {
    const upper = (status || '').toUpperCase();
    let badgeStyle = 'bg-[var(--color-status-danger-bg)]';
    let dotStyle = 'bg-[var(--color-status-danger)]';
    let textStyle = 'text-[var(--color-status-danger)]';
    let label = upper;

    if (upper === 'SUCCESS' || upper === 'COMPLETED') {
        badgeStyle = 'bg-[var(--color-status-success-bg)]';
        dotStyle = 'bg-[var(--color-status-success)]';
        textStyle = 'text-[var(--color-status-success)]';
        label = 'SUCCESS';
    } else if (upper === 'PROCESSING' || upper === 'PENDING') {
        badgeStyle = 'bg-[var(--color-status-warning-bg)]';
        dotStyle = 'bg-[var(--color-status-warning)]';
        textStyle = 'text-[var(--color-status-warning)]';
        label = 'PROCESSING';
    }

    return (
        <View className={`flex-row items-center gap-1.5 rounded-full px-2.5 py-0.5 ${badgeStyle}`}>
            <View className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
            <Text className={`text-[10px] font-bold uppercase ${textStyle}`}>{label}</Text>
        </View>
    );
}

interface WalletStatementsListComponentProps {
    transactions: WalletTransactionItemType[];
    onSelectTransaction: (transaction: WalletTransactionItemType) => void;
    walletTransactionsNotFound?: boolean;
    getWalletTransactionsIsFetching: boolean;
    totalCount: number;
    pagination: PaginationStateType;
    onPaginationChange: (next: PaginationStateType) => void;
    sortDescending: boolean;
    onToggleSort: () => void;
}

export default function WalletStatementsListComponent({
    transactions,
    onSelectTransaction,
    walletTransactionsNotFound = false,
    getWalletTransactionsIsFetching,
    totalCount,
    pagination,
    onPaginationChange,
    sortDescending,
    onToggleSort,
}: WalletStatementsListComponentProps) {
    return (
        <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] shadow-xs overflow-hidden">
            {/* List Subheader with Sort Toggle */}
            <View className="flex-row items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-app-subtle)] px-4 py-2.5">
                <Text className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                    Transactions
                </Text>

                <Pressable
                    onPress={onToggleSort}
                    className="flex-row items-center gap-1 rounded-lg px-2 py-1 active:bg-[var(--color-app-hover)]"
                    accessibilityRole="button"
                    accessibilityLabel="Sort transactions by date"
                >
                    <ArrowUpDown size={12} color="#4a5673" />
                    <Text className="text-[11px] font-semibold text-[var(--color-ink-soft)]">
                        {sortDescending ? 'Newest first' : 'Oldest first'}
                    </Text>
                </Pressable>
            </View>

            {getWalletTransactionsIsFetching ? (
                <View className="w-full min-h-[220px] items-center justify-center p-6">
                    <CircleFadeLoaderComponent size={34} color="#0c1830" />
                </View>
            ) : walletTransactionsNotFound ? (
                <View className="w-full min-h-[220px] items-center justify-center p-6">
                    <ReceiptText size={32} color="#4a5673" strokeWidth={1.5} />
                    <Text className="mt-3 text-sm font-semibold text-[var(--color-ink)]">
                        No transactions found
                    </Text>
                    <Text className="mt-1 text-center text-xs leading-5 text-[var(--color-ink-soft)] max-w-[260px]">
                        Wallet transactions will appear here once they are available.
                    </Text>
                </View>
            ) : transactions.length === 0 ? (
                <View className="w-full min-h-[160px] items-center justify-center p-6">
                    <Text className="text-center text-sm font-medium text-[var(--color-ink-muted)]">
                        No wallet transactions found matching your criteria.
                    </Text>
                </View>
            ) : (
                <View className="w-full divide-y divide-[var(--color-line-faint)]">
                    {transactions.map((item) => (
                        <Pressable
                            key={item._id || item.transaction_id}
                            testID={`walletStatements-item-${item.transaction_id}`}
                            onPress={() => onSelectTransaction(item)}
                            accessibilityRole="button"
                            className="px-4 py-3.5 flex-col gap-2.5 active:bg-[var(--color-app-hover)]"
                        >
                            {/* Top Row: Type, Status, Amount */}
                            <View className="flex-row items-center justify-between gap-2">
                                <View className="flex-row items-center gap-1.5 flex-wrap flex-1">
                                    <TypeBadge type={item.transaction_type} />
                                    <StatusBadge status={item.transaction_status} />
                                </View>

                                <View className="flex-row items-center gap-1.5">
                                    <Text className="text-sm font-bold text-[var(--color-ink)]">
                                        {formatDecimalFixed(item.amount, item.wallet_details.wallet_currency)}
                                    </Text>
                                    <ChevronRight size={15} color="#8a93a8" />
                                </View>
                            </View>

                            {/* Middle Row: ID & Wallet */}
                            <View className="flex-row items-center justify-between gap-2">
                                <Text className="text-xs font-mono font-medium text-[var(--color-ink-soft)]">
                                    {maskTransactionId(item.transaction_id)}
                                </Text>
                                <Text className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                                    {item.wallet_details.wallet_currency} ({item.wallet_details.wallet_type})
                                </Text>
                            </View>

                            {/* Bottom Row: Balance After, Fee, Date */}
                            <View className="flex-row items-center justify-between gap-2">
                                <Text className="text-[11px] text-[var(--color-ink-muted)]" numberOfLines={1}>
                                    Bal: {formatDecimalFixed(item.balance_after)} • Fee: {formatDecimalFixed(item.fee)}
                                </Text>
                                <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                    {formatDateTime(item.createdAt)}
                                </Text>
                            </View>
                        </Pressable>
                    ))}
                </View>
            )}

            <PaginationBarComponent
                totalCount={totalCount}
                pagination={pagination}
                onPaginationChange={onPaginationChange}
                pageSizeOptions={[7, 10, 20, 50]}
                idPrefix="walletStatements"
            />
        </View>
    );
}
