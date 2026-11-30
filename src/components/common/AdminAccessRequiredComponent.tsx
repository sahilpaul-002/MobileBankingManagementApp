import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import { useRouter } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import { Text, View } from 'react-native';

interface AdminAccessRequiredComponentProps {
    title?: string;
    description: string;
    buttonLabel: string;
    redirectHref: string;
    testId?: string;
}

export default function AdminAccessRequiredComponent({
    title = 'Admin Access Required',
    description,
    buttonLabel,
    redirectHref,
    testId = 'restricted-back-btn',
}: AdminAccessRequiredComponentProps) {
    const router = useRouter();

    return (
        <View className="flex-1 w-full bg-[var(--color-app)] p-6 items-center justify-center">
            <View className="w-full max-w-sm rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6 items-center shadow-xs">
                <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-[var(--color-status-danger-bg)] border border-[var(--color-status-danger)]/30">
                    <ShieldAlert size={28} color="#b03333" />
                </View>

                <Text className="text-center text-lg font-bold text-[var(--color-ink)]">
                    {title}
                </Text>

                <Text className="mt-2 text-center text-xs leading-5 text-[var(--color-ink-soft)]">
                    {description}
                </Text>

                <View className="mt-6 w-full">
                    <CustomButtonComponent
                        id={testId}
                        label={buttonLabel}
                        variant="navy"
                        onPress={() => router.push(redirectHref as any)}
                    />
                </View>
            </View>
        </View>
    );
}
