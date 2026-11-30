import { Check } from 'lucide-react-native';
import { Text, View } from 'react-native';

interface CurrencyConversionStepperComponentProps {
    currentStep: number;
}

const STEPS = [
    { id: 1, label: 'Details' },
    { id: 2, label: 'Review' },
    { id: 3, label: 'Confirmed' },
];

export default function CurrencyConversionStepperComponent({
    currentStep,
}: CurrencyConversionStepperComponentProps) {
    return (
        <View className="w-full py-2 flex-row items-center justify-between">
            {STEPS.map((step, index) => {
                const isCompleted = currentStep > step.id;
                const isActive = currentStep === step.id;

                return (
                    <View key={step.id} className="flex-row items-center flex-1">
                        <View className="flex-row items-center gap-2 shrink-0">
                            <View
                                className={`h-7 w-7 items-center justify-center rounded-full ${
                                    isCompleted
                                        ? 'bg-[var(--color-status-success)]'
                                        : isActive
                                        ? 'bg-[var(--color-navy)] border-2 border-[var(--color-gold)]'
                                        : 'bg-[var(--color-line-strong)]'
                                }`}
                            >
                                {isCompleted ? (
                                    <Check size={14} color="#ffffff" strokeWidth={3} />
                                ) : (
                                    <Text
                                        className={`text-xs font-bold ${
                                            isActive ? 'text-white' : 'text-[var(--color-ink-muted)]'
                                        }`}
                                    >
                                        {step.id}
                                    </Text>
                                )}
                            </View>

                            <Text
                                className={`text-xs font-semibold ${
                                    isActive || isCompleted
                                        ? 'text-[var(--color-ink)]'
                                        : 'text-[var(--color-ink-muted)]'
                                }`}
                            >
                                {step.label}
                            </Text>
                        </View>

                        {index < STEPS.length - 1 ? (
                            <View className="flex-1 mx-2 h-0.5 bg-[var(--color-line)] overflow-hidden">
                                <View
                                    className={`h-full ${
                                        isCompleted
                                            ? 'w-full bg-[var(--color-status-success)]'
                                            : 'w-0'
                                    }`}
                                />
                            </View>
                        ) : null}
                    </View>
                );
            })}
        </View>
    );
}
