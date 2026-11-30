import { Pressable, Text, View } from 'react-native';

export interface WalletSubTabItem<T extends string> {
    id: T;
    label: string;
}

interface DepositWalletsTabsComponentProps<T extends string> {
    tabs: WalletSubTabItem<T>[];
    activeTab: T;
    onTabChange: (tabId: T) => void;
    idPrefix: string;
}

export default function DepositWalletsTabsComponent<T extends string>({
    tabs,
    activeTab,
    onTabChange,
    idPrefix,
}: DepositWalletsTabsComponentProps<T>) {
    return (
        <View className="flex-row items-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-1">
            {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                    <Pressable
                        key={tab.id}
                        testID={`${idPrefix}-tab-${tab.id}`}
                        onPress={() => onTabChange(tab.id)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isActive }}
                        className={`flex-1 items-center justify-center rounded-lg py-2 px-2 ${
                            isActive
                                ? 'bg-[var(--color-navy)]'
                                : 'active:bg-[var(--color-app-hover)]'
                        }`}
                    >
                        <Text
                            numberOfLines={1}
                            className={`text-xs font-semibold ${
                                isActive ? 'text-white' : 'text-[var(--color-ink-muted)]'
                            }`}
                        >
                            {tab.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}
