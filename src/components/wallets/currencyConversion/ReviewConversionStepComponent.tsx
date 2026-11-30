import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import type { CurrencyConversionQuoteDataType } from '@/types/wallets/currencyConversionTypes';
import { formatDateTime } from '@/utils/formatters';
import { ArrowLeft, ArrowLeftRight, ArrowRight } from 'lucide-react-native';
import { Text, View } from 'react-native';

interface ReviewConversionStepComponentProps {
    quote: CurrencyConversionQuoteDataType;
    isExecuting: boolean;
    onBack: () => void;
    onExecute: () => void;
}

function DetailRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
    return (
        <View className="flex-col gap-0.5 py-1.5 border-b border-[var(--color-line-faint)]">
            <Text className="text-[11px] font-medium text-[var(--color-ink-muted)]">{label}</Text>
            <Text
                className={`text-xs font-semibold text-[var(--color-ink)] ${
                    mono ? 'font-mono tracking-wider' : ''
                }`}
            >
                {value}
            </Text>
        </View>
    );
}

export default function ReviewConversionStepComponent({
    quote,
    isExecuting,
    onBack,
    onExecute,
}: ReviewConversionStepComponentProps) {
    return (
        <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-5 shadow-xs flex-col gap-5">
            <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-soft)]">
                Review Conversion
            </Text>

            {/* Visual Summary */}
            <View className="flex-row items-center justify-around rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4">
                <View className="items-center gap-1">
                    <Text className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                        You convert
                    </Text>
                    <Text className="text-xl font-bold text-[var(--color-ink)]">
                        {parseFloat(quote.source.amount).toFixed(2)}
                    </Text>
                    <View className="rounded-full border border-[var(--color-line)] bg-[var(--color-app-surface)] px-2.5 py-0.5">
                        <Text className="text-[11px] font-bold text-[var(--color-ink-soft)]">
                            {quote.source.currency}
                        </Text>
                    </View>
                </View>

                <View className="items-center gap-1">
                    <ArrowLeftRight size={20} color="#d49a4d" />
                    <Text className="text-[10px] font-medium text-[var(--color-ink-muted)]">
                        {parseFloat(quote.exchange_rate).toFixed(2)}
                    </Text>
                </View>

                <View className="items-center gap-1">
                    <Text className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                        You receive
                    </Text>
                    <Text className="text-xl font-bold text-[var(--color-status-success)]">
                        {parseFloat(quote.destination.amount).toFixed(2)}
                    </Text>
                    <View className="rounded-full border border-[var(--color-line)] bg-[var(--color-app-surface)] px-2.5 py-0.5">
                        <Text className="text-[11px] font-bold text-[var(--color-ink-soft)]">
                            {quote.destination.currency}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Details */}
            <View className="flex-col">
                <DetailRow
                    label="Exchange Rate"
                    value={`1 ${quote.source.currency} = ${parseFloat(quote.exchange_rate).toFixed(2)} ${quote.destination.currency}`}
                    mono
                />
                <DetailRow
                    label="Conversion Fee"
                    value={`${parseFloat(quote.fee.amount).toFixed(2)} ${quote.fee.currency} (${parseFloat(quote.fee.percentage).toFixed(2)}%)`}
                />
                <DetailRow
                    label="Total Debit"
                    value={`${parseFloat(quote.total_debit.amount).toFixed(2)} ${quote.total_debit.currency}`}
                />
                <DetailRow label="Quote Status" value={quote.quote_status} />
                <DetailRow label="Quote ID" value={quote.quote_id} mono />
                <DetailRow label="Quote Expires At" value={formatDateTime(quote.expires_at, true)} />
            </View>

            {/* Actions */}
            <View className="pt-3 border-t border-[var(--color-line)] flex-row items-center gap-3">
                <View className="w-28">
                    <CustomButtonComponent
                        id="conversion-reviewBack-btn"
                        variant="outline"
                        onPress={onBack}
                        disabled={isExecuting}
                    >
                        <View className="flex-row items-center gap-1.5">
                            <ArrowLeft size={15} color="#0c1830" />
                            <Text className="text-sm font-semibold text-[var(--color-ink)]">Back</Text>
                        </View>
                    </CustomButtonComponent>
                </View>

                <View className="flex-1">
                    <CustomButtonComponent
                        id="conversion-execute-btn"
                        variant="navy"
                        onPress={onExecute}
                        showButtonLoader={isExecuting}
                    >
                        <View className="flex-row items-center gap-1.5">
                            <Text className="text-sm font-semibold text-white">
                                Execute Conversion
                            </Text>
                            <ArrowRight size={15} color="#ffffff" />
                        </View>
                    </CustomButtonComponent>
                </View>
            </View>
        </View>
    );
}
