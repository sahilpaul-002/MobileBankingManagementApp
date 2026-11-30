import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import type { CardTransactionItemType } from '@/types/cards/cardDetailsTypes';
import { formatDateTime, formatDecimalFixed } from '@/utils/formatters';
import { ShieldCheck, Store, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

function TypeBadge({ type }: { type: string }) {
    const upper = (type || '').toUpperCase();
    let badgeStyle = 'bg-[var(--color-app-subtle)]';
    let dotStyle = 'bg-[var(--color-ink-muted)]';
    let textStyle = 'text-[var(--color-ink-soft)]';

    if (upper === 'PURCHASE') {
        badgeStyle = 'bg-[var(--color-status-success-bg)]';
        dotStyle = 'bg-[var(--color-status-success)]';
        textStyle = 'text-[var(--color-status-success)]';
    } else if (upper === 'REFUND') {
        badgeStyle = 'bg-[var(--color-status-info-bg)]';
        dotStyle = 'bg-[var(--color-status-info)]';
        textStyle = 'text-[var(--color-status-info)]';
    }

    return (
        <View className={`flex-row items-center gap-1.5 rounded-full px-2.5 py-0.5 ${badgeStyle}`}>
            <View className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
            <Text className={`text-xs font-semibold ${textStyle}`}>
                {upper || 'TRANSACTION'}
            </Text>
        </View>
    );
}

function StatusBadge({ status }: { status: string }) {
    const upper = (status || '').toUpperCase();
    let badgeStyle = 'bg-[var(--color-status-danger-bg)]';
    let dotStyle = 'bg-[var(--color-status-danger)]';
    let textStyle = 'text-[var(--color-status-danger)]';

    if (upper === 'SUCCESS' || upper === 'COMPLETED') {
        badgeStyle = 'bg-[var(--color-status-success-bg)]';
        dotStyle = 'bg-[var(--color-status-success)]';
        textStyle = 'text-[var(--color-status-success)]';
    } else if (upper === 'PENDING' || upper === 'PROCESSING' || upper === 'REVERSED') {
        badgeStyle = 'bg-[var(--color-status-warning-bg)]';
        dotStyle = 'bg-[var(--color-status-warning)]';
        textStyle = 'text-[var(--color-status-warning)]';
    }

    return (
        <View className={`flex-row items-center gap-1.5 rounded-full px-2.5 py-0.5 ${badgeStyle}`}>
            <View className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
            <Text className={`text-xs font-semibold ${textStyle}`}>{upper || 'FAILED'}</Text>
        </View>
    );
}

function AuthStatusBadge({ status }: { status: string }) {
    const upper = (status || '').toUpperCase();
    let badgeStyle = 'bg-[var(--color-app-subtle)]';
    let textStyle = 'text-[var(--color-ink-soft)]';

    if (upper === 'AUTHORIZED') {
        badgeStyle = 'bg-[var(--color-status-success-bg)]';
        textStyle = 'text-[var(--color-status-success)]';
    } else if (upper === 'EXPIRED') {
        badgeStyle = 'bg-[var(--color-status-warning-bg)]';
        textStyle = 'text-[var(--color-status-warning)]';
    } else if (upper === 'REJECTED') {
        badgeStyle = 'bg-[var(--color-status-danger-bg)]';
        textStyle = 'text-[var(--color-status-danger)]';
    }

    return (
        <View className={`rounded-md px-2 py-0.5 ${badgeStyle}`}>
            <Text className={`text-[11px] font-bold uppercase ${textStyle}`}>
                {upper || '—'}
            </Text>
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

interface CardTransactionDetailsModalComponentProps {
    isOpen: boolean;
    onClose: () => void;
    transaction: CardTransactionItemType | null;
}

export default function CardTransactionDetailsModalComponent({
    isOpen,
    onClose,
    transaction,
}: CardTransactionDetailsModalComponentProps) {
    if (!transaction) return null;

    const currency = transaction.currency || 'USD';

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
                    accessibilityLabel="Close card transaction details modal"
                />

                <View className="w-full max-h-[88%] rounded-t-3xl border-t border-[var(--color-line)] bg-[var(--color-app-surface)] shadow-2xl pb-6">
                    {/* Header */}
                    <View className="flex-row items-center justify-between border-b border-[var(--color-line)] px-6 py-4">
                        <Text className="text-lg font-bold text-[var(--color-ink)]">
                            Card Transaction Details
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
                            {/* Top Summary */}
                            <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-2">
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                        Transaction Type
                                    </Text>
                                    <TypeBadge type={transaction.transaction_type} />
                                </View>

                                <Text className="mt-1 text-2xl font-bold text-[var(--color-ink)]">
                                    ${formatDecimalFixed(transaction.amount, currency)}
                                </Text>

                                <View className="mt-1 flex-row items-center justify-between">
                                    <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                        Transaction Status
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
                                <DetailRow label="Reference ID" value={transaction.reference_id || '—'} />
                                <DetailRow label="Card Type" value={(transaction.card_type || 'VIRTUAL').toUpperCase()} />
                                <DetailRow label="Currency" value={currency} />
                                <DetailRow
                                    label="Amount"
                                    value={`$${formatDecimalFixed(transaction.amount, currency)}`}
                                />
                                <DetailRow
                                    label="Fee"
                                    value={`$${formatDecimalFixed(transaction.fee, currency)}`}
                                />
                            </View>

                            {/* Authorization Details */}
                            <View className="flex-col gap-1 pt-4 border-t border-[var(--color-line)]">
                                <View className="flex-row items-center gap-1.5 mb-1">
                                    <ShieldCheck size={14} color="#d49a4d" />
                                    <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                        — AUTHORIZATION DETAILS
                                    </Text>
                                </View>
                                <DetailRow
                                    label="Authorization Type"
                                    value={transaction.authorization_type || '—'}
                                />
                                <View className="flex-row items-center justify-between py-1.5">
                                    <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                                        Authorization Status
                                    </Text>
                                    <AuthStatusBadge status={transaction.authorization_status} />
                                </View>
                            </View>

                            {/* Merchant Details */}
                            <View className="flex-col gap-1 pt-4 border-t border-[var(--color-line)]">
                                <View className="flex-row items-center gap-1.5 mb-1">
                                    <Store size={14} color="#d49a4d" />
                                    <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                        — MERCHANT DETAILS
                                    </Text>
                                </View>
                                <DetailRow label="Merchant Name" value={transaction.merchant_name || '—'} />
                                <DetailRow
                                    label="Category"
                                    value={
                                        transaction.merchant_category
                                            ? transaction.merchant_category.replace(/_/g, ' ')
                                            : '—'
                                    }
                                />
                                <DetailRow label="Country" value={transaction.merchant_country || '—'} />
                            </View>

                            {/* Timestamps */}
                            <View className="flex-col gap-1 pt-4 border-t border-[var(--color-line)]">
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">
                                    — TIMESTAMPS
                                </Text>
                                <DetailRow label="Created At" value={formatDateTime(transaction.createdAt, true)} />
                                <DetailRow label="Updated At" value={formatDateTime(transaction.updatedAt, true)} />
                            </View>
                        </View>
                    </ScrollView>

                    {/* Footer */}
                    <View className="px-6 pt-3 border-t border-[var(--color-line)]">
                        <CustomButtonComponent
                            id="cardTxDetails-close-btn"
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
