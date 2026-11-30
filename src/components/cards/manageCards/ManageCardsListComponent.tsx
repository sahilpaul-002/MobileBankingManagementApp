import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import PaginationBarComponent, {
    type PaginationStateType,
} from '@/components/common/PaginationBarComponent';
import DepositWalletsTabsComponent from '@/components/wallets/depositWallets/DepositWalletsTabsComponent';
import type { CardItemType } from '@/types/cards/manageCardsTypes';
import { formatDateShort, maskCardNumber } from '@/utils/formatters';
import { Calendar, CreditCard, Search, Wifi, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

type CardFilterTab = 'all' | 'virtual' | 'physical';

const CARD_TABS: { id: CardFilterTab; label: string }[] = [
    { id: 'all', label: 'All Cards' },
    { id: 'virtual', label: 'Virtual' },
    { id: 'physical', label: 'Physical' },
];

const CARD_STATUS_DOTS: Record<string, string> = {
    ACTIVE: 'bg-emerald-400',
    INACTIVE: 'bg-rose-400',
    SUSPENDED: 'bg-amber-400',
    FROZEN: 'bg-amber-400',
    BLOCKED: 'bg-rose-400',
};

interface ManageCardsListComponentProps {
    cards: CardItemType[];
    onSelectCard: (card: CardItemType) => void;
    cardsNotFound?: boolean;
    getCardsIsFetching: boolean;
    totalCount: number;
    pagination: PaginationStateType;
    onPaginationChange: (next: PaginationStateType) => void;
}

export default function ManageCardsListComponent({
    cards,
    onSelectCard,
    cardsNotFound = false,
    getCardsIsFetching,
    totalCount,
    pagination,
    onPaginationChange,
}: ManageCardsListComponentProps) {
    const [activeTab, setActiveTab] = useState<CardFilterTab>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const filteredCards = useMemo(() => {
        let result = cards;

        if (activeTab === 'virtual') {
            result = result.filter((c) => c.card_type?.toUpperCase() === 'VIRTUAL');
        } else if (activeTab === 'physical') {
            result = result.filter((c) => c.card_type?.toUpperCase() === 'PHYSICAL');
        }

        const query = searchQuery.toLowerCase().trim();
        if (query) {
            result = result.filter(
                (c) =>
                    c.card_number?.toLowerCase().includes(query) ||
                    c.name_on_card?.toLowerCase().includes(query) ||
                    c.card_currency?.toLowerCase().includes(query) ||
                    c.card_status?.toLowerCase().includes(query) ||
                    c.card_type?.toLowerCase().includes(query)
            );
        }

        return result;
    }, [cards, activeTab, searchQuery]);

    return (
        <View className="w-full flex-col gap-4">
            {/* Search Bar */}
            <View className="flex-row items-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-surface)] px-3.5">
                <Search size={16} color="#8a93a8" />
                <TextInput
                    testID="manageCards-search-input"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search by card number, name, type, or status..."
                    placeholderTextColor="#8a93a8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="h-11 flex-1 pl-2.5 text-sm text-[var(--color-ink)]"
                />
                {searchQuery.length > 0 ? (
                    <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                        <X size={15} color="#8a93a8" />
                    </Pressable>
                ) : null}
            </View>

            {/* Type Tabs */}
            <DepositWalletsTabsComponent
                tabs={CARD_TABS}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                idPrefix="manageCards"
            />

            {/* Content */}
            {getCardsIsFetching ? (
                <View className="w-full min-h-[240px] items-center justify-center rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6">
                    <CircleFadeLoaderComponent size={36} color="#0c1830" />
                </View>
            ) : cardsNotFound ? (
                <View className="w-full min-h-[240px] items-center justify-center rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6">
                    <CreditCard size={36} color="#4a5673" strokeWidth={1.5} />
                    <Text className="mt-3 text-base font-semibold text-[var(--color-ink)]">
                        No cards found
                    </Text>
                    <Text className="mt-1 text-center text-xs leading-5 text-[var(--color-ink-soft)] max-w-[280px]">
                        Cards will appear here once they are issued for your cardholder account.
                    </Text>
                </View>
            ) : filteredCards.length === 0 ? (
                <View className="w-full min-h-[180px] items-center justify-center rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6">
                    <Text className="text-sm font-semibold text-[var(--color-ink)]">
                        No matching cards
                    </Text>
                    <Text className="mt-1 text-xs text-[var(--color-ink-muted)]">
                        No cards match the selected filter or search criteria.
                    </Text>
                </View>
            ) : (
                <View className="flex-col gap-4">
                    {filteredCards.map((card) => {
                        const statusKey = card.card_status?.toUpperCase() || '';
                        const dotClass = CARD_STATUS_DOTS[statusKey] ?? 'bg-white/70';

                        return (
                            <Pressable
                                key={card._id}
                                testID={`manageCards-card-${card._id}`}
                                onPress={() => onSelectCard(card)}
                                accessibilityRole="button"
                                accessibilityLabel={`${card.name_on_card || 'Card'} ${card.card_type}`}
                                className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-4 shadow-xs active:border-[var(--color-gold)] flex-col gap-3"
                            >
                                {/* Midnight Navy Card Graphic */}
                                <View className="w-full min-h-[144px] rounded-xl bg-[#0c1830] p-4 border border-[#243452] justify-between">
                                    {/* Top Row: Chip/Wifi + Currency + Status */}
                                    <View className="flex-row items-center justify-between">
                                        <View className="flex-row items-center gap-2">
                                            <Text className="text-xs font-bold uppercase tracking-wider text-[var(--color-gold-light)]">
                                                {card.card_currency || 'USD'}
                                            </Text>
                                            <Wifi size={14} color="#94a3b8" />
                                        </View>

                                        <View className="flex-row items-center gap-1.5">
                                            <View className={`h-2 w-2 rounded-full ${dotClass}`} />
                                            <Text className="text-[10px] font-semibold uppercase tracking-wide text-slate-200">
                                                {card.card_status || 'unknown'}
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Card Number */}
                                    <View className="py-3">
                                        <Text className="text-lg font-semibold tracking-widest text-slate-100 font-mono">
                                            {maskCardNumber(card.card_number)}
                                        </Text>
                                    </View>

                                    {/* Bottom Row: Holder Name & Type */}
                                    <View className="flex-row items-center justify-between gap-2">
                                        <Text
                                            numberOfLines={1}
                                            className="flex-1 text-xs font-semibold uppercase tracking-wide text-slate-300"
                                        >
                                            {card.name_on_card || 'Cardholder'}
                                        </Text>
                                        <Text className="text-[10px] font-bold uppercase text-[var(--color-gold)]">
                                            {card.card_type}
                                        </Text>
                                    </View>
                                </View>

                                {/* Metadata Footer */}
                                <View className="flex-row items-center gap-1.5 pt-1 border-t border-[var(--color-line-faint)]">
                                    <Calendar size={13} color="#8a93a8" />
                                    <Text className="text-xs text-[var(--color-ink-muted)]">
                                        Issued: {formatDateShort(card.issued_date)}
                                    </Text>
                                </View>
                            </Pressable>
                        );
                    })}
                </View>
            )}

            {totalCount > 0 ? (
                <View className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] overflow-hidden">
                    <PaginationBarComponent
                        totalCount={totalCount}
                        pagination={pagination}
                        onPaginationChange={onPaginationChange}
                        pageSizeOptions={[6, 9, 12, 24]}
                        idPrefix="manageCards"
                    />
                </View>
            ) : null}
        </View>
    );
}
