import CustomInputComponent from '@/components/common/CustomInputComponent';
import type {
    CreateCardFormInput,
    CreateCardFormOutput,
} from '@/utils/cardLimitsSchema';
import { Shield } from 'lucide-react-native';
import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { Text, View } from 'react-native';

interface CardLimitsFieldsComponentProps {
    control: Control<CreateCardFormInput, unknown, CreateCardFormOutput>;
    errors: FieldErrors<CreateCardFormInput>;
}

export default function CardLimitsFieldsComponent({
    control,
    errors,
}: CardLimitsFieldsComponentProps) {
    const cardLimitsErrors = errors.cardLimits as
        | {
              dailyLimit?: { message?: string };
              monthlyLimit?: { message?: string };
              yearlyLimit?: { message?: string };
          }
        | undefined;

    return (
        <View className="w-full flex-col gap-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4">
            <View className="flex-row items-start gap-2.5">
                <Shield size={16} color="#d49a4d" />
                <View className="flex-1 flex-col">
                    <Text className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                        Spending Limits{' '}
                        <Text className="font-normal lowercase text-[var(--color-ink-muted)]">
                            (optional)
                        </Text>
                    </Text>
                    <Text className="mt-0.5 text-[11px] leading-4 text-[var(--color-ink-muted)]">
                        If one limit is provided, daily, monthly, and yearly limits must all be specified.
                    </Text>
                </View>
            </View>

            <View className="flex-col gap-3 pt-1">
                <Controller
                    name="cardLimits.dailyLimit"
                    control={control}
                    render={({ field }) => (
                        <CustomInputComponent
                            id="createCard-input-dailyLimit"
                            label="Daily Limit ($ USD)"
                            placeholder="e.g. 1000.00"
                            keyboardType="decimal-pad"
                            fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                            value={field.value}
                            onChangeText={field.onChange}
                            onBlur={field.onBlur}
                            error={cardLimitsErrors?.dailyLimit?.message}
                        />
                    )}
                />

                <Controller
                    name="cardLimits.monthlyLimit"
                    control={control}
                    render={({ field }) => (
                        <CustomInputComponent
                            id="createCard-input-monthlyLimit"
                            label="Monthly Limit ($ USD)"
                            placeholder="e.g. 5000.00"
                            keyboardType="decimal-pad"
                            fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                            value={field.value}
                            onChangeText={field.onChange}
                            onBlur={field.onBlur}
                            error={cardLimitsErrors?.monthlyLimit?.message}
                        />
                    )}
                />

                <Controller
                    name="cardLimits.yearlyLimit"
                    control={control}
                    render={({ field }) => (
                        <CustomInputComponent
                            id="createCard-input-yearlyLimit"
                            label="Yearly Limit ($ USD)"
                            placeholder="e.g. 50000.00"
                            keyboardType="decimal-pad"
                            fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                            value={field.value}
                            onChangeText={field.onChange}
                            onBlur={field.onBlur}
                            error={cardLimitsErrors?.yearlyLimit?.message}
                        />
                    )}
                />
            </View>
        </View>
    );
}
