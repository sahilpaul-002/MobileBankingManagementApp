import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import type { CurrencyConversionQuoteDataType } from '@/types/wallets/currencyConversionTypes';
import { formatDateTime } from '@/utils/formatters';
import { Info } from 'lucide-react-native';
import { Text, View } from 'react-native';

interface ConversionQuoteSummaryCardComponentProps {
    quote: CurrencyConversionQuoteDataType | null;
    isLoading?: boolean;
}

export default function ConversionQuoteSummaryCardComponent({
    quote,
    isLoading = false,
}: ConversionQuoteSummaryCardComponentProps) {
    return (
        <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-5 shadow-xs flex-col gap-4">
            <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-soft)]">
                Conversion Summary
            </Text>

            {isLoading ? (
                <View className="py-6 items-center justify-center gap-2">
                    <CircleFadeLoaderComponent size={28} color="#0c1830" containerClassName="py-2 items-center justify-center" />
                    <Text className="text-xs text-[var(--color-ink-muted)]">
                        Generating quote...
                    </Text>
                </View>
            ) : !quote ? (
                <View className="py-3">
                    <Text className="text-xs font-medium text-[var(--color-gold)]">
                        Get a conversion quote to view the summary.
                    </Text>
                </View>
            ) : (
                <View className="flex-col gap-3">
                    <View className="flex-row items-center justify-between">
                        <Text className="text-xs text-[var(--color-ink-muted)]">You convert</Text>
                        <Text className="text-xs font-semibold text-[var(--color-ink)]">
                            {parseFloat(quote.source.amount).toFixed(2)} {quote.source.currency}
                        </Text>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <Text className="text-xs text-[var(--color-ink-muted)]">
                            Fee ({parseFloat(quote.fee.percentage).toFixed(2)}%)
                        </Text>
                        <Text className="text-xs font-semibold text-[var(--color-ink)]">
                            {parseFloat(quote.fee.amount).toFixed(2)} {quote.fee.currency}
                        </Text>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <Text className="text-xs text-[var(--color-ink-muted)]">FX Rate</Text>
                        <Text className="text-xs font-semibold text-[var(--color-ink)]">
                            {parseFloat(quote.exchange_rate).toFixed(2)}
                        </Text>
                    </View>

                    <View className="h-px w-full bg-[var(--color-line)] my-1" />

                    <View className="flex-row items-center justify-between">
                        <Text className="text-xs font-semibold text-[var(--color-ink)]">
                            You receive
                        </Text>
                        <Text className="text-xs font-bold text-[var(--color-status-success)]">
                            {parseFloat(quote.destination.amount).toFixed(2)} {quote.destination.currency}
                        </Text>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <Text className="text-xs font-semibold text-[var(--color-ink)]">
                            Total debit
                        </Text>
                        <Text className="text-xs font-bold text-[var(--color-ink)]">
                            {parseFloat(quote.total_debit.amount).toFixed(2)} {quote.total_debit.currency}
                        </Text>
                    </View>

                    <View className="mt-1 flex-row items-start gap-2 rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-3">
                        <Info size={14} color="#4a5673" />
                        <Text className="flex-1 text-[11px] leading-4 text-[var(--color-ink-soft)]">
                            Quote expires at{' '}
                            <Text className="font-bold text-[var(--color-ink)]">
                                {formatDateTime(quote.expires_at, true)}
                            </Text>
                        </Text>
                    </View>
                </View>
            )}
        </View>
    );
}
