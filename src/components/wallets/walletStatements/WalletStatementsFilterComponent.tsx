import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CustomDateRangeFilterComponent, {
    type DateRange,
} from '@/components/common/CustomDateRangeFilterComponent';
import DepositWalletsTabsComponent from '@/components/wallets/depositWallets/DepositWalletsTabsComponent';
import { RefreshCw, Search, X } from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';

type WalletTransactionTypeTab = 'ALL' | 'LOAD' | 'WITHDRAW' | 'RELEASE';

const TYPE_TABS: { id: WalletTransactionTypeTab; label: string }[] = [
    { id: 'ALL', label: 'All Types' },
    { id: 'LOAD', label: 'Load' },
    { id: 'WITHDRAW', label: 'Withdraw' },
    { id: 'RELEASE', label: 'Release' },
];

interface WalletStatementsFilterComponentProps {
    searchQuery: string;
    onSearchChange: (value: string) => void;
    selectedType: string;
    onTypeChange: (type: string) => void;
    dateRange: DateRange;
    onDateRangeApply: (range: DateRange) => void;
    onDateRangeClear: () => void;
    onRefresh: () => void;
    isRefreshing: boolean;
}

export default function WalletStatementsFilterComponent({
    searchQuery,
    onSearchChange,
    selectedType,
    onTypeChange,
    dateRange,
    onDateRangeApply,
    onDateRangeClear,
    onRefresh,
    isRefreshing,
}: WalletStatementsFilterComponentProps) {
    return (
        <View className="w-full flex-col gap-3">
            {/* Type Tabs */}
            <DepositWalletsTabsComponent<WalletTransactionTypeTab>
                tabs={TYPE_TABS}
                activeTab={selectedType as WalletTransactionTypeTab}
                onTabChange={onTypeChange}
                idPrefix="walletStatements"
            />

            {/* Search Input */}
            <View className="flex-row items-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-surface)] px-3.5">
                <Search size={16} color="#8a93a8" />
                <TextInput
                    testID="walletStatements-search-input"
                    value={searchQuery}
                    onChangeText={onSearchChange}
                    placeholder="Search by currency, type, or remarks..."
                    placeholderTextColor="#8a93a8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="h-11 flex-1 pl-2.5 text-sm text-[var(--color-ink)]"
                />
                {searchQuery.length > 0 ? (
                    <Pressable
                        onPress={() => onSearchChange('')}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Clear search"
                    >
                        <X size={15} color="#8a93a8" />
                    </Pressable>
                ) : null}
            </View>

            {/* Date Range + Refresh */}
            <View className="flex-row items-center gap-2.5">
                <CustomDateRangeFilterComponent
                    value={dateRange}
                    onApply={onDateRangeApply}
                    onClear={onDateRangeClear}
                />

                <View className="w-11">
                    <CustomButtonComponent
                        id="walletStatements-refresh-btn"
                        variant="outline"
                        buttonClassName="h-11 w-11 px-0 py-0 rounded-xl"
                        onPress={onRefresh}
                        disabled={isRefreshing}
                        accessibilityLabel="Refresh wallet statements"
                    >
                        <RefreshCw size={16} color="#0c1830" />
                    </CustomButtonComponent>
                </View>
            </View>
        </View>
    );
}
