import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import type { WalletItemType, WalletType } from '@/types/wallets/depositWalletsTypes';
import { formatDecimalFixed } from '@/utils/formatters';
import { ChevronRight, Search, WalletCards, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import DepositWalletsTabsComponent from './DepositWalletsTabsComponent';

type WalletTabId = 'all' | 'fiat' | 'crypto';

const WALLET_TABS: { id: WalletTabId; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'fiat', label: 'Fiat' },
    { id: 'crypto', label: 'Crypto' },
];

const STATUS_BADGE_STYLES: Record<string, { container: string; dot: string; text: string }> = {
    ACTIVE: {
        container: 'bg-[var(--color-status-success-bg)]',
        dot: 'bg-[var(--color-status-success)]',
        text: 'text-[var(--color-status-success)]',
    },
    INACTIVE: {
        container: 'bg-[var(--color-status-danger-bg)]',
        dot: 'bg-[var(--color-status-danger)]',
        text: 'text-[var(--color-status-danger)]',
    },
    SUSPENDED: {
        container: 'bg-[var(--color-status-warning-bg)]',
        dot: 'bg-[var(--color-status-warning)]',
        text: 'text-[var(--color-status-warning)]',
    },
};

const WALLET_TYPE_STYLES: Record<WalletType, { container: string; text: string }> = {
    FIAT: {
        container: 'bg-[var(--color-status-info-bg)]',
        text: 'text-[var(--color-status-info)]',
    },
    CRYPTO: {
        container: 'bg-[var(--color-gold-soft)]',
        text: 'text-[var(--color-gold)]',
    },
};

interface DepositWalletsListComponentProps {
    wallets: WalletItemType[];
    onSelectWallet: (wallet: WalletItemType) => void;
    selectedWalletId?: string | null;
    walletsDetailsNotFound?: boolean;
    getWalletsDetailsIsFetching: boolean;
}

export default function DepositWalletsListComponent({
    wallets,
    onSelectWallet,
    selectedWalletId,
    walletsDetailsNotFound = false,
    getWalletsDetailsIsFetching,
}: DepositWalletsListComponentProps) {
    const [activeTab, setActiveTab] = useState<WalletTabId>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const filteredWallets = useMemo(() => {
        let result = wallets;

        if (activeTab === 'fiat') {
            result = result.filter((w) => w.wallet_type === 'FIAT');
        } else if (activeTab === 'crypto') {
            result = result.filter((w) => w.wallet_type === 'CRYPTO');
        }

        const query = searchQuery.toLowerCase().trim();
        if (query) {
            result = result.filter(
                (w) =>
                    w.wallet_currency.toLowerCase().includes(query) ||
                    w.wallet_status.toLowerCase().includes(query) ||
                    w.wallet_type.toLowerCase().includes(query)
            );
        }

        return result;
    }, [wallets, activeTab, searchQuery]);

    return (
        <View className="w-full flex-col gap-4">
            {/* Tab Navigation */}
            <DepositWalletsTabsComponent
                tabs={WALLET_TABS}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                idPrefix="depositWalletsList"
            />

            {/* Search Filter */}
            <View className="flex-row items-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-surface)] px-3.5">
                <Search size={16} color="#8a93a8" />
                <TextInput
                    testID="depositWalletsList-search-input"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Filter by currency, type, or status..."
                    placeholderTextColor="#8a93a8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="h-11 flex-1 pl-2.5 text-sm text-[var(--color-ink)]"
                />
                {searchQuery.length > 0 ? (
                    <Pressable
                        onPress={() => setSearchQuery('')}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Clear search"
                    >
                        <X size={15} color="#8a93a8" />
                    </Pressable>
                ) : null}
            </View>

            {/* List / States */}
            {getWalletsDetailsIsFetching ? (
                <View className="w-full min-h-[220px] items-center justify-center rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6">
                    <CircleFadeLoaderComponent size={34} color="#0c1830" />
                </View>
            ) : walletsDetailsNotFound ? (
                <View className="w-full min-h-[220px] items-center justify-center rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6">
                    <WalletCards size={32} color="#4a5673" strokeWidth={1.5} />
                    <Text className="mt-3 text-sm font-semibold text-[var(--color-ink)]">
                        No wallets found
                    </Text>
                    <Text className="mt-1 text-center text-xs leading-5 text-[var(--color-ink-soft)] max-w-[260px]">
                        Deposit wallets will appear here once they are available.
                    </Text>
                </View>
            ) : filteredWallets.length === 0 ? (
                <View className="w-full min-h-[160px] items-center justify-center rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6">
                    <Text className="text-sm font-medium text-[var(--color-ink-muted)]">
                        No wallets found matching your filter.
                    </Text>
                </View>
            ) : (
                <View className="w-full flex-col gap-3">
                    {filteredWallets.map((wallet) => {
                        const isSelected = wallet._id === selectedWalletId;
                        const statusStyle = STATUS_BADGE_STYLES[wallet.wallet_status] ?? {
                            container: 'bg-[var(--color-app-subtle)]',
                            dot: 'bg-[var(--color-ink-muted)]',
                            text: 'text-[var(--color-ink-muted)]',
                        };
                        const typeStyle = WALLET_TYPE_STYLES[wallet.wallet_type];

                        return (
                            <Pressable
                                key={wallet._id}
                                testID={`depositWalletsList-item-${wallet.wallet_currency}`}
                                onPress={() => onSelectWallet(wallet)}
                                accessibilityRole="button"
                                accessibilityLabel={`${wallet.wallet_currency} ${wallet.wallet_type} wallet`}
                                className={`w-full rounded-2xl border bg-[var(--color-app-surface)] p-4 shadow-xs active:bg-[var(--color-app-hover)] ${
                                    isSelected
                                        ? 'border-[var(--color-gold)]'
                                        : 'border-[var(--color-line)]'
                                }`}
                            >
                                {/* Header Row */}
                                <View className="flex-row items-center justify-between gap-2">
                                    <View className="flex-row items-center gap-2">
                                        <Text className="text-base font-bold uppercase tracking-wide text-[var(--color-ink)]">
                                            {wallet.wallet_currency}
                                        </Text>
                                        <View className={`rounded-full px-2.5 py-0.5 ${typeStyle.container}`}>
                                            <Text className={`text-[10px] font-bold uppercase tracking-wide ${typeStyle.text}`}>
                                                {wallet.wallet_type}
                                            </Text>
                                        </View>
                                    </View>

                                    <View className="flex-row items-center gap-2">
                                        <View className={`flex-row items-center gap-1.5 rounded-full px-2.5 py-0.5 ${statusStyle.container}`}>
                                            <View className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                                            <Text className={`text-[10px] font-bold uppercase ${statusStyle.text}`}>
                                                {wallet.wallet_status}
                                            </Text>
                                        </View>
                                        <ChevronRight size={16} color="#8a93a8" />
                                    </View>
                                </View>

                                {/* Balance Metrics */}
                                <View className="mt-3 pt-3 border-t border-[var(--color-line-faint)] flex-row items-center justify-between gap-2">
                                    <View className="flex-1">
                                        <Text className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                            Account
                                        </Text>
                                        <Text className="mt-0.5 text-sm font-bold text-[var(--color-ink)]">
                                            {formatDecimalFixed(wallet.account_balance)}
                                        </Text>
                                    </View>

                                    <View className="flex-1 items-center">
                                        <Text className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                            Available
                                        </Text>
                                        <Text className="mt-0.5 text-sm font-bold text-[var(--color-status-success)]">
                                            {formatDecimalFixed(wallet.available_balance)}
                                        </Text>
                                    </View>

                                    <View className="flex-1 items-end">
                                        <Text className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                            Holding
                                        </Text>
                                        <Text className="mt-0.5 text-sm font-bold text-[var(--color-status-warning)]">
                                            {formatDecimalFixed(wallet.holding_amount)}
                                        </Text>
                                    </View>
                                </View>
                            </Pressable>
                        );
                    })}
                </View>
            )}
        </View>
    );
}
