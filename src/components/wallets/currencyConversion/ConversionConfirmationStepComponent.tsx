import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import { ROUTE_NAMES } from '@/routes/routeNames';
import type { ExecuteConversionDataType } from '@/types/wallets/currencyConversionTypes';
import { useRouter } from 'expo-router';
import { ArrowLeftRight, ArrowRight, Check } from 'lucide-react-native';
import { Text, View } from 'react-native';

interface ConversionConfirmationStepComponentProps {
    result: ExecuteConversionDataType;
    onConvertAnother: () => void;
}

function DetailRow({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row items-center justify-between gap-2 py-1">
            <Text className="text-xs font-medium text-[var(--color-ink-muted)]">{label}</Text>
            <Text className="text-right text-xs font-semibold text-[var(--color-ink)]">
                {value}
            </Text>
        </View>
    );
}

export default function ConversionConfirmationStepComponent({
    result,
    onConvertAnother,
}: ConversionConfirmationStepComponentProps) {
    const router = useRouter();

    return (
        <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6 shadow-xs items-center flex-col gap-5">
            {/* Success Icon */}
            <View className="h-14 w-14 items-center justify-center rounded-full bg-[var(--color-status-success-bg)]">
                <Check size={28} color="#1f8a5b" strokeWidth={2.5} />
            </View>

            {/* Title */}
            <View className="items-center gap-1.5">
                <Text className="text-xl font-bold text-[var(--color-ink)]">
                    Conversion Complete
                </Text>
                <Text className="text-center text-xs leading-5 text-[var(--color-ink-soft)]">
                    Successfully converted{' '}
                    <Text className="font-bold text-[var(--color-ink)]">
                        {parseFloat(result.source_amount).toFixed(2)} {result.source_currency}
                    </Text>{' '}
                    to{' '}
                    <Text className="font-bold text-[var(--color-status-success)]">
                        {parseFloat(result.destination_amount).toFixed(2)} {result.destination_currency}
                    </Text>
                    .
                </Text>
            </View>

            {/* Summary Card */}
            <View className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-3">
                <View className="flex-row items-center justify-around pb-3 border-b border-[var(--color-line)]">
                    <View className="items-center gap-0.5">
                        <Text className="text-lg font-bold text-[var(--color-ink)]">
                            {parseFloat(result.source_amount).toFixed(2)}
                        </Text>
                        <Text className="text-[10px] font-bold text-[var(--color-ink-soft)]">
                            {result.source_currency}
                        </Text>
                    </View>

                    <ArrowLeftRight size={16} color="#d49a4d" />

                    <View className="items-center gap-0.5">
                        <Text className="text-lg font-bold text-[var(--color-status-success)]">
                            {parseFloat(result.destination_amount).toFixed(2)}
                        </Text>
                        <Text className="text-[10px] font-bold text-[var(--color-ink-soft)]">
                            {result.destination_currency}
                        </Text>
                    </View>
                </View>

                <View className="flex-col gap-1">
                    <DetailRow label="Reference ID" value={result.conversion_reference_id} />
                    <DetailRow
                        label="Exchange Rate"
                        value={parseFloat(result.exchange_rate).toFixed(2)}
                    />
                    <DetailRow
                        label="Conversion Fee"
                        value={`${parseFloat(result.conversion_fee).toFixed(2)} ${result.source_currency}`}
                    />
                    <DetailRow
                        label="Amount after Fee"
                        value={`${parseFloat(result.amount_after_fee).toFixed(2)} ${result.source_currency}`}
                    />

                    <View className="h-px w-full bg-[var(--color-line)] my-1.5" />

                    <DetailRow
                        label="Source Balance Before"
                        value={`${parseFloat(result.source_balance_before).toFixed(2)} ${result.source_currency}`}
                    />
                    <DetailRow
                        label="Source Balance After"
                        value={`${parseFloat(result.source_balance_after).toFixed(2)} ${result.source_currency}`}
                    />
                    <DetailRow
                        label="Destination Balance Before"
                        value={`${parseFloat(result.destination_balance_before).toFixed(2)} ${result.destination_currency}`}
                    />
                    <DetailRow
                        label="Destination Balance After"
                        value={`${parseFloat(result.destination_balance_after).toFixed(2)} ${result.destination_currency}`}
                    />
                </View>
            </View>

            {/* Actions */}
            <View className="w-full flex-col gap-2.5">
                <CustomButtonComponent
                    id="conversion-viewStatements-btn"
                    variant="navy"
                    onPress={() => router.push(ROUTE_NAMES.WALLETS.STATEMENTS as any)}
                >
                    <View className="flex-row items-center gap-1.5">
                        <Text className="text-sm font-semibold text-white">
                            View in Statements
                        </Text>
                        <ArrowRight size={15} color="#ffffff" />
                    </View>
                </CustomButtonComponent>

                <CustomButtonComponent
                    id="conversion-convertAnother-btn"
                    label="Convert Another"
                    variant="outline"
                    onPress={onConvertAnother}
                />
            </View>
        </View>
    );
}
