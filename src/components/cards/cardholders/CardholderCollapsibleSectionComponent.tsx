import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

interface CardholderCollapsibleSectionComponentProps {
    title: string;
    defaultOpen?: boolean;
    children: ReactNode;
}

export default function CardholderCollapsibleSectionComponent({
    title,
    defaultOpen = false,
    children,
}: CardholderCollapsibleSectionComponentProps) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <View className="flex-col pt-4 border-t border-[var(--color-line)]">
            <Pressable
                onPress={() => setIsOpen((prev) => !prev)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                className="flex-row items-center justify-between py-1"
            >
                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                    {title}
                </Text>
                {isOpen ? (
                    <ChevronUp size={16} color="#8a93a8" />
                ) : (
                    <ChevronDown size={16} color="#8a93a8" />
                )}
            </Pressable>

            {isOpen ? <View className="pt-3 flex-col gap-2.5">{children}</View> : null}
        </View>
    );
}
