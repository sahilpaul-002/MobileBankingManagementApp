import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CustomInputComponent from '@/components/common/CustomInputComponent';
import CustomSelectComponent from '@/components/common/CustomSelectComponent';
import type {
    CurrencyConversionQuoteDataType,
    WalletBalanceItemType,
} from '@/types/wallets/currencyConversionTypes';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeftRight, ArrowRight, Info, WalletCards } from 'lucide-react-native';
import { Controller, useForm, useWatch, type SubmitHandler } from 'react-hook-form';
import { Text, View } from 'react-native';
import { z } from 'zod';

const FIAT_CURRENCIES = ['USD', 'EUR', 'SGD'];
const CRYPTO_CURRENCIES = ['USDT', 'USDC'];

function isValidPair(source: string, destination: string): boolean {
    if (!source || !destination || source === destination) return false;
    const srcIsFiat = FIAT_CURRENCIES.includes(source);
    const dstIsFiat = FIAT_CURRENCIES.includes(destination);
    const srcIsCrypto = CRYPTO_CURRENCIES.includes(source);
    const dstIsCrypto = CRYPTO_CURRENCIES.includes(destination);

    if (srcIsFiat && dstIsFiat) return true;
    if (source === 'USD' && dstIsCrypto) return true;
    if (srcIsCrypto && destination === 'USD') return true;
    return false;
}

const conversionFormSchema = z
    .object({
        source_currency: z.string().min(1, 'Please select source wallet currency'),
        destination_currency: z.string().min(1, 'Please select destination wallet currency'),
        amount: z
            .string()
            .min(1, 'Amount is required')
            .refine((val) => !Number.isNaN(Number(val)) && Number(val) > 0, {
                message: 'Amount must be greater than 0',
            }),
    })
    .refine((data) => data.source_currency !== data.destination_currency, {
        message: 'Source and destination currencies must be different',
        path: ['destination_currency'],
    })
    .refine((data) => isValidPair(data.source_currency, data.destination_currency), {
        message:
            'Invalid conversion pair. Only FIAT-to-FIAT or USD↔Crypto conversions are supported.',
        path: ['destination_currency'],
    });

export type ConversionFormData = z.infer<typeof conversionFormSchema>;

interface ConversionDetailsStepComponentProps {
    wallets: WalletBalanceItemType[];
    walletsBalancesListNotFound?: boolean;
    initialValues?: ConversionFormData | null;
    quote: CurrencyConversionQuoteDataType | null;
    isQuoteLoading: boolean;
    onGenerateQuote: (data: ConversionFormData) => void;
    onResetQuote: () => void;
    onContinue: () => void;
}

export default function ConversionDetailsStepComponent({
    wallets,
    walletsBalancesListNotFound = false,
    initialValues,
    quote,
    isQuoteLoading,
    onGenerateQuote,
    onResetQuote,
    onContinue,
}: ConversionDetailsStepComponentProps) {
    const {
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<ConversionFormData>({
        resolver: zodResolver(conversionFormSchema),
        mode: 'onTouched',
        reValidateMode: 'onChange',
        defaultValues: {
            source_currency: initialValues?.source_currency ?? '',
            destination_currency: initialValues?.destination_currency ?? '',
            amount: initialValues?.amount ?? '',
        },
    });

    const watchedSource = useWatch({ control, name: 'source_currency' });
    const watchedDestination = useWatch({ control, name: 'destination_currency' });

    const walletSelectOptions = (wallets ?? []).map((w) => ({
        label: `${w.wallet_currency} (${w.wallet_type})`,
        value: w.wallet_currency,
    }));

    const sourceWallet = wallets?.find((w) => w.wallet_currency === watchedSource) ?? null;
    const destinationWallet =
        wallets?.find((w) => w.wallet_currency === watchedDestination) ?? null;

    const handleFormSubmit: SubmitHandler<ConversionFormData> = (data) => {
        onGenerateQuote(data);
    };

    if (walletsBalancesListNotFound) {
        return (
            <View className="w-full min-h-[280px] rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6 items-center justify-center shadow-xs">
                <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-subtle)]">
                    <WalletCards size={28} color="#8a93a8" />
                </View>

                <Text className="text-center text-base font-bold text-[var(--color-ink)]">
                    Wallet Balance Details Not Found
                </Text>

                <Text className="mt-2 text-center text-xs leading-5 text-[var(--color-ink-muted)] max-w-xs">
                    We couldn&apos;t find any wallet balance details for your account. Please create a wallet before starting a currency conversion.
                </Text>
            </View>
        );
    }

    return (
        <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-5 shadow-xs flex-col gap-5">
            <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-soft)]">
                Conversion Details
            </Text>

            {/* Info Banner */}
            <View className="flex-row items-start gap-2.5 rounded-xl border border-[var(--color-status-info)]/20 bg-[var(--color-status-info-bg)] p-3.5">
                <Info size={16} color="#2a6fdb" />
                <Text className="flex-1 text-[11px] leading-4 text-[var(--color-status-info)]">
                    <Text className="font-bold">Supported conversions: </Text>
                    FIAT-to-FIAT (USD, EUR, SGD) and USD-to-Crypto / Crypto-to-USD (USDT, USDC). Crypto-to-Crypto and non-USD FIAT-to-Crypto pairs are not supported.
                </Text>
            </View>

            {/* Source Wallet */}
            <View className="flex-col gap-2">
                <Controller
                    name="source_currency"
                    control={control}
                    render={({ field }) => (
                        <CustomSelectComponent
                            id="conversion-select-sourceCurrency"
                            fieldLabel="From Wallet"
                            placeholder="Select source wallet"
                            labels={walletSelectOptions}
                            fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                            value={field.value || null}
                            onChange={(val) => {
                                field.onChange(val);
                                if (quote) onResetQuote();
                            }}
                            error={errors?.source_currency?.message}
                        />
                    )}
                />

                <View className="flex-row items-center justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-app-subtle)] px-3.5 py-2">
                    <Text className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                        Available Balance
                    </Text>
                    <Text className="text-xs font-bold text-[var(--color-ink-soft)]">
                        {sourceWallet
                            ? `${parseFloat(sourceWallet.available_balance).toFixed(2)} ${sourceWallet.wallet_currency}`
                            : '—'}
                    </Text>
                </View>
            </View>

            {/* Destination Wallet */}
            <View className="flex-col gap-2">
                <Controller
                    name="destination_currency"
                    control={control}
                    render={({ field }) => (
                        <CustomSelectComponent
                            id="conversion-select-destinationCurrency"
                            fieldLabel="To Wallet"
                            placeholder="Select destination wallet"
                            labels={walletSelectOptions}
                            fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                            value={field.value || null}
                            onChange={(val) => {
                                field.onChange(val);
                                if (quote) onResetQuote();
                            }}
                            error={errors?.destination_currency?.message}
                        />
                    )}
                />

                <View className="flex-row items-center justify-between rounded-lg border border-[var(--color-line)] bg-[var(--color-app-subtle)] px-3.5 py-2">
                    <Text className="text-[11px] font-medium text-[var(--color-ink-muted)]">
                        Available Balance
                    </Text>
                    <Text className="text-xs font-bold text-[var(--color-ink-soft)]">
                        {destinationWallet
                            ? `${parseFloat(destinationWallet.available_balance).toFixed(2)} ${destinationWallet.wallet_currency}`
                            : '—'}
                    </Text>
                </View>
            </View>

            {/* Amount */}
            <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                    <CustomInputComponent
                        id="conversion-input-amount"
                        label="Amount to convert"
                        placeholder="e.g. 100"
                        keyboardType="decimal-pad"
                        fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                        value={field.value}
                        onChangeText={(text) => {
                            field.onChange(text);
                            if (quote) onResetQuote();
                        }}
                        onBlur={field.onBlur}
                        error={errors?.amount?.message}
                    />
                )}
            />

            {/* Actions */}
            <View className="pt-4 border-t border-[var(--color-line)] flex-row items-center gap-3">
                {!quote ? (
                    <View className="flex-1">
                        <CustomButtonComponent
                            id="conversion-generateQuote-btn"
                            variant="navy"
                            onPress={() => void handleSubmit(handleFormSubmit)()}
                            showButtonLoader={isQuoteLoading}
                        >
                            <View className="flex-row items-center gap-2">
                                <ArrowLeftRight size={15} color="#ffffff" />
                                <Text className="text-sm font-semibold text-white">
                                    Get Conversion Quote
                                </Text>
                            </View>
                        </CustomButtonComponent>
                    </View>
                ) : (
                    <>
                        <View className="flex-1">
                            <CustomButtonComponent
                                id="conversion-resetQuote-btn"
                                label="New Quote"
                                variant="outline"
                                onPress={onResetQuote}
                            />
                        </View>
                        <View className="flex-1">
                            <CustomButtonComponent
                                id="conversion-continueStep1-btn"
                                variant="navy"
                                onPress={onContinue}
                            >
                                <View className="flex-row items-center gap-1.5">
                                    <Text className="text-sm font-semibold text-white">
                                        Continue
                                    </Text>
                                    <ArrowRight size={15} color="#ffffff" />
                                </View>
                            </CustomButtonComponent>
                        </View>
                    </>
                )}
            </View>
        </View>
    );
}
