import VerificationGateComponent from '@/components/common/VerificationGateComponent';
import { useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectIsAdmin, selectIsMasterAdmin } from '@/redux/slice/user/userSlice';
import { ROUTE_NAMES } from '@/routes/routeNames';
import { Slot, usePathname, useRouter } from 'expo-router';
import { ArrowLeftRight, ReceiptText, Wallet } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

export default function WalletsLayout() {
    const router = useRouter();
    const pathname = usePathname();

    const isAdmin = useAppSelector(selectIsAdmin);
    const isMasterAdmin = useAppSelector(selectIsMasterAdmin);
    const isAuthorizedAdmin = isAdmin || isMasterAdmin;

    const activeRouteKey = useMemo(() => {
        if (pathname.includes('/wallets/statements')) return 'statements';
        if (pathname.includes('/wallets/currencyConversion')) return 'currencyConversion';
        return 'deposit';
    }, [pathname]);

    const navItems = useMemo(() => {
        const items: {
            key: string;
            title: string;
            href: string;
            icon: typeof Wallet;
        }[] = [
            {
                key: 'deposit',
                title: 'Deposit Wallets',
                href: ROUTE_NAMES.WALLETS.DEPOSIT,
                icon: Wallet,
            },
            {
                key: 'statements',
                title: 'Statements',
                href: ROUTE_NAMES.WALLETS.STATEMENTS,
                icon: ReceiptText,
            },
        ];

        if (isAuthorizedAdmin) {
            items.push({
                key: 'currencyConversion',
                title: 'Conversion',
                href: ROUTE_NAMES.WALLETS.CURRENCY_CONVERSION,
                icon: ArrowLeftRight,
            });
        }

        return items;
    }, [isAuthorizedAdmin]);

    return (
        <View className="flex-1 w-full bg-[var(--color-app)]">
            {/* Top Horizontal Segmented Sub-Nav Pills */}
            <View className="w-full bg-[#0c1830] px-4 pb-3 pt-1 border-b border-[#16264a]">
                <View className="flex-row items-center gap-1.5 rounded-xl bg-[#0a1428] p-1 border border-[#16264a]">
                    {navItems.map((item) => {
                        const isActive = activeRouteKey === item.key;
                        const Icon = item.icon;

                        return (
                            <Pressable
                                key={item.key}
                                testID={`wallets-subnav-${item.key}`}
                                onPress={() => router.push(item.href as any)}
                                accessibilityRole="tab"
                                accessibilityState={{ selected: isActive }}
                                className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-lg py-2 px-1 ${
                                    isActive
                                        ? 'bg-[#16264a] border border-[#2e4270]'
                                        : 'active:bg-[#121f3a]'
                                }`}
                            >
                                <Icon
                                    size={13}
                                    color={isActive ? '#d49a4d' : '#8a93a8'}
                                />
                                <Text
                                    className={`text-xs font-bold ${
                                        isActive ? 'text-[#d49a4d]' : 'text-[#8a93a8]'
                                    }`}
                                    numberOfLines={1}
                                >
                                    {item.title}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            </View>

            {/* Active Screen View */}
            <View className="flex-1 w-full bg-[var(--color-app)]">
                <VerificationGateComponent featureName="Wallets">
                    <Slot />
                </VerificationGateComponent>
            </View>
        </View>
    );
}
