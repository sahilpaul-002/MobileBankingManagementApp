import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import type { WalletTransactionItemType } from '@/types/wallets/walletTransactionsTypes';
import { formatDateTime, formatDecimalFixed } from '@/utils/formatters';
import { X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

function TypeBadge({ type }: { type: string }) {
    const upper = (type || '').toUpperCase();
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
            <Text className={`text-xs font-semibold ${textStyle}`}>{upper}</Text>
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
            <Text className={`text-xs font-semibold ${textStyle}`}>{label}</Text>
        </View>
    );
}

function DetailRow({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row items-center justify-between gap-3 py-1.5">
            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">{label}</Text>
            <Text className="flex-1 text-right text-xs font-semibold text-[var(--color-ink)]" numberOfLines={1}>
                {value}
            </Text>
        </View>
    );
}

interface WalletTransactionDetailsModalComponentProps {
    isOpen: boolean;
    onClose: () => void;
    transaction: WalletTransactionItemType | null;
}

export default function WalletTransactionDetailsModalComponent({
    isOpen,
    onClose,
    transaction,
}: WalletTransactionDetailsModalComponentProps) {
    if (!transaction) return null;

    const currency = transaction.wallet_details.wallet_currency;

    return (
        <Modal
            animationType="slide"
            transparent
            visible={isOpen}
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/60 justify-end">
                <Pressable
                    className="flex-1"
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close transaction details modal"
                />

                <View className="w-full max-h-[88%] rounded-t-3xl border-t border-[var(--color-line)] bg-[var(--color-app-surface)] shadow-2xl pb-6">
                    {/* Header */}
                    <View className="flex-row items-center justify-between border-b border-[var(--color-line)] px-6 py-4">
                        <Text className="text-lg font-bold text-[var(--color-ink)]">
                            Wallet Transaction Details
                        </Text>

                        <Pressable
                            onPress={onClose}
                            className="h-8 w-8 items-center justify-center rounded-full bg-[var(--color-app-subtle)]"
                            accessibilityRole="button"
                            accessibilityLabel="Close modal"
                        >
                            <X size={18} color="#0c1830" />
                        </Pressable>
                    </View>

                    {/* Body */}
                    <ScrollView
                        className="px-6 py-5"
                        contentContainerStyle={{ paddingBottom: 24 }}
                        showsVerticalScrollIndicator={false}
                    >
                        <View className="flex-col gap-5">
                            {/* Amount & Status Card */}
                            <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-2">
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                        Transaction Type
                                    </Text>
                                    <TypeBadge type={transaction.transaction_type} />
                                </View>

                                <Text className="mt-1 text-2xl font-bold text-[var(--color-ink)]">
                                    {formatDecimalFixed(transaction.amount, currency)}
                                </Text>

                                <View className="mt-1 flex-row items-center justify-between">
                                    <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                        Status
                                    </Text>
                                    <StatusBadge status={transaction.transaction_status} />
                                </View>
                            </View>

                            {/* Transaction Summary */}
                            <View className="flex-col gap-1">
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">
                                    — TRANSACTION SUMMARY
                                </Text>
                                <DetailRow label="Transaction ID" value={transaction.transaction_id} />
                                <DetailRow label="Wallet Type" value={transaction.wallet_details.wallet_type} />
                                <DetailRow label="Currency" value={currency} />
                                <DetailRow label="Amount" value={formatDecimalFixed(transaction.amount, currency)} />
                                <DetailRow label="Fee" value={formatDecimalFixed(transaction.fee, currency)} />
                                <DetailRow
                                    label="Balance Before"
                                    value={formatDecimalFixed(transaction.balance_before, currency)}
                                />
                                <DetailRow
                                    label="Balance After"
                                    value={formatDecimalFixed(transaction.balance_after, currency)}
                                />
                            </View>

                            {/* Timestamps */}
                            <View className="flex-col gap-1 pt-4 border-t border-[var(--color-line)]">
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">
                                    — TIMESTAMPS
                                </Text>
                                <DetailRow label="Created At" value={formatDateTime(transaction.createdAt, true)} />
                                <DetailRow label="Updated At" value={formatDateTime(transaction.updatedAt, true)} />
                            </View>

                            {/* Remarks */}
                            <View className="flex-col gap-2 pt-4 border-t border-[var(--color-line)]">
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                    — REMARKS
                                </Text>
                                <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-3">
                                    <Text className="text-xs leading-5 text-[var(--color-ink-soft)]">
                                        {transaction.remarks || 'No additional remarks.'}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </ScrollView>

                    {/* Footer */}
                    <View className="px-6 pt-3 border-t border-[var(--color-line)]">
                        <CustomButtonComponent
                            id="walletTxDetails-close-btn"
                            label="Close"
                            variant="outline"
                            onPress={onClose}
                        />
                    </View>
                </View>
            </View>
        </Modal>
    );
}
