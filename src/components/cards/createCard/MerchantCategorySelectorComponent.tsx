import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import { MERCHANT_CATEGORIES } from '@/types/cards/cardDetailsTypes';
import { Check, ChevronRight, Search, Square, Store, Tag, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

export function formatCategoryLabel(category: string): string {
    return category
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
}

interface MerchantCategoriesPickerViewProps {
    selectedCategories: string[];
    onApply: (categories: string[]) => void;
    onCancel: () => void;
}

export function MerchantCategoriesPickerView({
    selectedCategories,
    onApply,
    onCancel,
}: MerchantCategoriesPickerViewProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [tempSelected, setTempSelected] = useState<string[]>(selectedCategories);

    const filteredCategories = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();
        if (!query) return MERCHANT_CATEGORIES;
        return MERCHANT_CATEGORIES.filter((cat) =>
            cat.toLowerCase().replace(/_/g, ' ').includes(query)
        );
    }, [searchQuery]);

    const handleToggleCategory = (category: string) => {
        if (tempSelected.includes(category)) {
            setTempSelected(tempSelected.filter((c) => c !== category));
        } else {
            setTempSelected([...tempSelected, category]);
        }
    };

    return (
        <View className="flex-1 flex-col">
            {/* Search & Quick Actions */}
            <View className="px-6 py-3 border-b border-[var(--color-line)] bg-[var(--color-app-subtle)] flex-col gap-2.5">
                <View className="flex-row items-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-surface)] px-3">
                    <Search size={15} color="#8a93a8" />
                    <TextInput
                        testID="merchantCategories-search-input"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder="Search categories (e.g. Grocery, Airline)..."
                        placeholderTextColor="#8a93a8"
                        autoCapitalize="none"
                        autoCorrect={false}
                        className="h-10 flex-1 pl-2 text-xs text-[var(--color-ink)]"
                    />
                    {searchQuery.length > 0 ? (
                        <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                            <X size={14} color="#8a93a8" />
                        </Pressable>
                    ) : null}
                </View>

                <View className="flex-row items-center justify-between">
                    <Text className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                        {tempSelected.length} selected
                    </Text>
                    <View className="flex-row items-center gap-3">
                        <Pressable onPress={() => setTempSelected([...MERCHANT_CATEGORIES])}>
                            <Text className="text-xs font-semibold text-[var(--color-ink-soft)]">
                                Select All
                            </Text>
                        </Pressable>
                        <Text className="text-[var(--color-line-strong)]">|</Text>
                        <Pressable onPress={() => setTempSelected([])}>
                            <Text className="text-xs font-semibold text-[var(--color-status-danger)]">
                                Deselect All
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>

            {/* Categories List */}
            <ScrollView
                className="flex-1 px-6 py-4"
                contentContainerStyle={{ paddingBottom: 20 }}
                showsVerticalScrollIndicator={false}
            >
                {filteredCategories.length === 0 ? (
                    <View className="py-10 items-center justify-center gap-2">
                        <Tag size={28} color="#8a93a8" />
                        <Text className="text-xs text-[var(--color-ink-muted)]">
                            No matching merchant category found
                        </Text>
                    </View>
                ) : (
                    <View className="flex-row flex-wrap gap-2">
                        {filteredCategories.map((category) => {
                            const isSelected = tempSelected.includes(category);
                            return (
                                <Pressable
                                    key={category}
                                    testID={`merchantCategory-item-${category}`}
                                    onPress={() => handleToggleCategory(category)}
                                    className={`w-[48.5%] flex-row items-center justify-between gap-2 rounded-xl border p-3 ${
                                        isSelected
                                            ? 'border-[var(--color-navy)] bg-[var(--color-navy)]'
                                            : 'border-[var(--color-line)] bg-[var(--color-app-surface)] active:bg-[var(--color-app-hover)]'
                                    }`}
                                >
                                    <Text
                                        numberOfLines={1}
                                        className={`flex-1 text-xs font-medium ${
                                            isSelected ? 'text-white font-semibold' : 'text-[var(--color-ink)]'
                                        }`}
                                    >
                                        {formatCategoryLabel(category)}
                                    </Text>
                                    {isSelected ? (
                                        <Check size={14} color="#e2b06b" />
                                    ) : (
                                        <Square size={14} color="#b4bbcc" />
                                    )}
                                </Pressable>
                            );
                        })}
                    </View>
                )}
            </ScrollView>

            {/* Footer */}
            <View className="px-6 py-3 border-t border-[var(--color-line)] flex-row items-center justify-between gap-2">
                <Pressable
                    testID="merchantCategoriesModal-clear-btn"
                    onPress={() => onApply([])}
                    className="py-2 px-1"
                >
                    <Text className="text-xs font-semibold text-[var(--color-ink-muted)]">
                        Clear All
                    </Text>
                </Pressable>

                <View className="flex-row items-center gap-2">
                    <View className="w-24">
                        <CustomButtonComponent
                            id="merchantCategoriesModal-cancel-btn"
                            label="Cancel"
                            variant="outline"
                            onPress={onCancel}
                        />
                    </View>
                    <View className="w-28">
                        <CustomButtonComponent
                            id="merchantCategoriesModal-apply-btn"
                            label={`Apply (${tempSelected.length})`}
                            variant="navy"
                            onPress={() => onApply(tempSelected)}
                        />
                    </View>
                </View>
            </View>
        </View>
    );
}

interface MerchantCategorySelectorComponentProps {
    value: string[];
    onChange: (categories: string[]) => void;
    onOpenPicker: () => void;
    error?: string | undefined;
}

export default function MerchantCategorySelectorComponent({
    value = [],
    onChange,
    onOpenPicker,
    error,
}: MerchantCategorySelectorComponentProps) {
    const handleRemoveCategory = (categoryToRemove: string) => {
        onChange(value.filter((c) => c !== categoryToRemove));
    };

    return (
        <View className="w-full flex-col gap-2">
            <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
                    Merchant Categories{' '}
                    <Text className="font-normal lowercase text-[var(--color-ink-muted)]">
                        (optional)
                    </Text>
                </Text>
                {value.length > 0 ? (
                    <Text className="text-xs font-semibold text-[var(--color-gold)]">
                        {value.length} selected
                    </Text>
                ) : null}
            </View>

            <Pressable
                testID="merchantCategory-selector-trigger"
                onPress={onOpenPicker}
                accessibilityRole="button"
                className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-3.5 flex-row items-center justify-between gap-2 active:bg-[var(--color-app-hover)]"
            >
                <View className="flex-row items-center gap-2.5 flex-1">
                    <View className="rounded-lg border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-2">
                        <Store size={16} color="#d49a4d" />
                    </View>

                    {value.length > 0 ? (
                        <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
                            {value.slice(0, 2).map((cat) => (
                                <View
                                    key={cat}
                                    className="flex-row items-center gap-1 rounded-md bg-[var(--color-navy)] px-2 py-1"
                                >
                                    <Tag size={10} color="#e2b06b" />
                                    <Text className="max-w-[90px] text-[11px] font-medium text-white" numberOfLines={1}>
                                        {formatCategoryLabel(cat)}
                                    </Text>
                                    <Pressable
                                        onPress={() => handleRemoveCategory(cat)}
                                        hitSlop={6}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Remove ${cat}`}
                                    >
                                        <X size={11} color="#c8d2e6" />
                                    </Pressable>
                                </View>
                            ))}

                            {value.length > 2 ? (
                                <View className="rounded-md border border-[var(--color-line)] bg-[var(--color-app-subtle)] px-2 py-0.5">
                                    <Text className="text-[11px] font-semibold text-[var(--color-ink-soft)]">
                                        +{value.length - 2} more
                                    </Text>
                                </View>
                            ) : null}
                        </View>
                    ) : (
                        <View className="flex-1 flex-col">
                            <Text className="text-xs font-semibold text-[var(--color-ink)]">
                                All Categories Allowed
                            </Text>
                            <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                Tap to restrict to specific merchant categories
                            </Text>
                        </View>
                    )}
                </View>

                <View className="flex-row items-center gap-0.5">
                    <Text className="text-xs font-medium text-[var(--color-ink-muted)]">
                        {value.length > 0 ? 'Edit' : 'Configure'}
                    </Text>
                    <ChevronRight size={15} color="#8a93a8" />
                </View>
            </Pressable>

            {error ? (
                <Text className="text-xs font-medium text-[var(--color-status-danger)]">
                    {error}
                </Text>
            ) : null}
        </View>
    );
}
