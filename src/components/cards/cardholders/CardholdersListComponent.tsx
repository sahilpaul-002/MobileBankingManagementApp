import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import PaginationBarComponent, {
    type PaginationStateType,
} from '@/components/common/PaginationBarComponent';
import type { CardholderItemType } from '@/types/cards/cardholderTypes';
import { formatDateShort } from '@/utils/formatters';
import { ChevronRight, Search, Users, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

const KYC_STATUS_STYLES: Record<string, { bg: string; text: string }> = {
    PENDING: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    'IN-PROGRESS': { bg: 'bg-[var(--color-status-info-bg)]', text: 'text-[var(--color-status-info)]' },
    RFI: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    COMPLETED: { bg: 'bg-[var(--color-status-success-bg)]', text: 'text-[var(--color-status-success)]' },
};

const ACCOUNT_STATUS_STYLES: Record<string, { bg: string; text: string }> = {
    DISABLED: { bg: 'bg-[var(--color-status-danger-bg)]', text: 'text-[var(--color-status-danger)]' },
    'PRE-VERIFIED': { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    VERIFIED: { bg: 'bg-[var(--color-status-info-bg)]', text: 'text-[var(--color-status-info)]' },
    ACTIVE: { bg: 'bg-[var(--color-status-success-bg)]', text: 'text-[var(--color-status-success)]' },
};

interface CardholdersListComponentProps {
    cardholders: CardholderItemType[];
    onSelectCardholder: (cardholder: CardholderItemType) => void;
    cardholdersNotFound?: boolean;
    getCardholdersIsFetching: boolean;
    totalCount: number;
    pagination: PaginationStateType;
    onPaginationChange: (next: PaginationStateType) => void;
}

export default function CardholdersListComponent({
    cardholders,
    onSelectCardholder,
    cardholdersNotFound = false,
    getCardholdersIsFetching,
    totalCount,
    pagination,
    onPaginationChange,
}: CardholdersListComponentProps) {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredCardholders = useMemo(() => {
        if (!searchQuery.trim()) return cardholders;
        const query = searchQuery.toLowerCase().trim();
        return cardholders.filter(
            (item) =>
                item.full_name.toLowerCase().includes(query) ||
                item.email.toLowerCase().includes(query)
        );
    }, [cardholders, searchQuery]);

    return (
        <View className="w-full flex-col gap-4">
            {/* Search Input */}
            <View className="flex-row items-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-surface)] px-3.5">
                <Search size={16} color="#8a93a8" />
                <TextInput
                    testID="cardholdersList-search-input"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Filter by name or email..."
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

            {/* List Card */}
            <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] shadow-xs overflow-hidden">
                {getCardholdersIsFetching ? (
                    <View className="w-full min-h-[220px] items-center justify-center p-6">
                        <CircleFadeLoaderComponent size={34} color="#0c1830" />
                    </View>
                ) : cardholdersNotFound ? (
                    <View className="w-full min-h-[220px] items-center justify-center p-6">
                        <Users size={32} color="#4a5673" strokeWidth={1.5} />
                        <Text className="mt-3 text-sm font-semibold text-[var(--color-ink)]">
                            No cardholders found
                        </Text>
                        <Text className="mt-1 text-center text-xs leading-5 text-[var(--color-ink-soft)] max-w-[260px]">
                            Cardholders will appear here once they are available.
                        </Text>
                    </View>
                ) : filteredCardholders.length === 0 ? (
                    <View className="w-full min-h-[160px] items-center justify-center p-6">
                        <Text className="text-sm font-medium text-[var(--color-ink-muted)]">
                            No cardholders found matching your filter.
                        </Text>
                    </View>
                ) : (
                    <View className="w-full divide-y divide-[var(--color-line-faint)]">
                        {filteredCardholders.map((item) => {
                            const kycStyle = KYC_STATUS_STYLES[item.kyc_status] ?? {
                                bg: 'bg-[var(--color-app-subtle)]',
                                text: 'text-[var(--color-ink-soft)]',
                            };
                            const statusStyle = ACCOUNT_STATUS_STYLES[item.status] ?? {
                                bg: 'bg-[var(--color-app-subtle)]',
                                text: 'text-[var(--color-ink-soft)]',
                            };

                            return (
                                <Pressable
                                    key={item._id}
                                    testID={`cardholdersList-item-${item._id}`}
                                    onPress={() => onSelectCardholder(item)}
                                    accessibilityRole="button"
                                    className="px-4 py-3.5 flex-col gap-2 active:bg-[var(--color-app-hover)]"
                                >
                                    <View className="flex-row items-center justify-between gap-2">
                                        <View className="flex-1">
                                            <Text
                                                numberOfLines={1}
                                                className="text-sm font-bold text-[var(--color-ink)]"
                                            >
                                                {item.full_name || '—'}
                                            </Text>
                                            <Text
                                                numberOfLines={1}
                                                className="mt-0.5 text-xs text-[var(--color-ink-muted)]"
                                            >
                                                {item.email || '—'}
                                            </Text>
                                        </View>
                                        <ChevronRight size={16} color="#8a93a8" />
                                    </View>

                                    <View className="flex-row items-center justify-between gap-2 pt-1">
                                        <View className="flex-row items-center gap-1.5 flex-wrap">
                                            <View className={`rounded-full px-2 py-0.5 ${kycStyle.bg}`}>
                                                <Text className={`text-[10px] font-bold uppercase ${kycStyle.text}`}>
                                                    KYC: {item.kyc_status || '—'}
                                                </Text>
                                            </View>
                                            <View className={`rounded-full px-2 py-0.5 ${statusStyle.bg}`}>
                                                <Text className={`text-[10px] font-bold uppercase ${statusStyle.text}`}>
                                                    {item.status || '—'}
                                                </Text>
                                            </View>
                                        </View>

                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                            {formatDateShort(item.createdAt)}
                                        </Text>
                                    </View>
                                </Pressable>
                            );
                        })}
                    </View>
                )}

                <PaginationBarComponent
                    totalCount={totalCount}
                    pagination={pagination}
                    onPaginationChange={onPaginationChange}
                    pageSizeOptions={[7, 10, 20, 50]}
                    idPrefix="cardholdersList"
                />
            </View>
        </View>
    );
}
