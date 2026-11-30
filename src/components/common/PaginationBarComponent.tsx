import CustomSelectComponent from '@/components/common/CustomSelectComponent';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

export interface PaginationStateType {
    pageIndex: number;
    pageSize: number;
}

interface PaginationBarComponentProps {
    totalCount: number;
    pagination: PaginationStateType;
    onPaginationChange: (next: PaginationStateType) => void;
    pageSizeOptions?: number[];
    compact?: boolean;
    idPrefix?: string;
}

export default function PaginationBarComponent({
    totalCount,
    pagination,
    onPaginationChange,
    pageSizeOptions = [7, 10, 20, 50],
    compact = false,
    idPrefix = 'pagination',
}: PaginationBarComponentProps) {
    if (totalCount <= 0) return null;

    const totalPages = Math.max(1, Math.ceil(totalCount / pagination.pageSize));
    const startRecord = pagination.pageIndex * pagination.pageSize + 1;
    const endRecord = Math.min(
        (pagination.pageIndex + 1) * pagination.pageSize,
        totalCount
    );

    const selectItems = pageSizeOptions.map((size) => ({
        label: compact ? `${size}/pg` : `Show ${size}`,
        value: String(size),
    }));

    const isFirstPage = pagination.pageIndex === 0;
    const isLastPage = pagination.pageIndex >= totalPages - 1;

    return (
        <View
            className={`w-full border-t border-[var(--color-line)] ${
                compact ? 'pt-3 flex-row items-center justify-between gap-2' : 'px-4 py-3 flex-col gap-3'
            }`}
        >
            <View className="flex-row items-center justify-between">
                <Text className="text-xs text-[var(--color-ink-muted)]">
                    {compact ? '' : 'Showing '}
                    <Text className="font-semibold text-[var(--color-ink)]">{startRecord}</Text>
                    {' - '}
                    <Text className="font-semibold text-[var(--color-ink)]">{endRecord}</Text>
                    {' of '}
                    <Text className="font-semibold text-[var(--color-ink)]">{totalCount}</Text>
                </Text>

                {!compact ? (
                    <View className="w-28">
                        <CustomSelectComponent
                            id={`${idPrefix}-pageSize`}
                            label="Page size"
                            labels={selectItems}
                            selectTriggerClassName="h-9 px-2.5"
                            value={String(pagination.pageSize)}
                            onChange={(val) => {
                                const nextSize = Number(val);
                                if (Number.isFinite(nextSize) && nextSize > 0) {
                                    onPaginationChange({
                                        pageIndex: 0,
                                        pageSize: nextSize,
                                    });
                                }
                            }}
                        />
                    </View>
                ) : null}
            </View>

            <View className="flex-row items-center justify-between gap-2">
                {compact ? (
                    <View className="w-24">
                        <CustomSelectComponent
                            id={`${idPrefix}-pageSize`}
                            label="Size"
                            labels={selectItems}
                            selectTriggerClassName="h-8 px-2"
                            value={String(pagination.pageSize)}
                            onChange={(val) => {
                                const nextSize = Number(val);
                                if (Number.isFinite(nextSize) && nextSize > 0) {
                                    onPaginationChange({
                                        pageIndex: 0,
                                        pageSize: nextSize,
                                    });
                                }
                            }}
                        />
                    </View>
                ) : null}

                <View className="flex-1 flex-row items-center justify-end gap-2">
                    <Pressable
                        testID={`${idPrefix}-prev-btn`}
                        disabled={isFirstPage}
                        onPress={() =>
                            onPaginationChange({
                                ...pagination,
                                pageIndex: Math.max(0, pagination.pageIndex - 1),
                            })
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Previous page"
                        accessibilityState={{ disabled: isFirstPage }}
                        className={`flex-row items-center gap-1 rounded-lg border border-[var(--color-line)] bg-[var(--color-app-surface)] px-3 py-1.5 ${
                            isFirstPage ? 'opacity-40' : 'active:bg-[var(--color-app-hover)]'
                        }`}
                    >
                        <ChevronLeft size={14} color="#0c1830" />
                        <Text className="text-xs font-semibold text-[var(--color-ink)]">
                            Prev
                        </Text>
                    </Pressable>

                    <Text className="text-xs font-medium text-[var(--color-ink-muted)] px-1">
                        {pagination.pageIndex + 1} / {totalPages}
                    </Text>

                    <Pressable
                        testID={`${idPrefix}-next-btn`}
                        disabled={isLastPage}
                        onPress={() =>
                            onPaginationChange({
                                ...pagination,
                                pageIndex: pagination.pageIndex + 1,
                            })
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Next page"
                        accessibilityState={{ disabled: isLastPage }}
                        className={`flex-row items-center gap-1 rounded-lg border border-[var(--color-line)] bg-[var(--color-app-surface)] px-3 py-1.5 ${
                            isLastPage ? 'opacity-40' : 'active:bg-[var(--color-app-hover)]'
                        }`}
                    >
                        <Text className="text-xs font-semibold text-[var(--color-ink)]">
                            Next
                        </Text>
                        <ChevronRight size={14} color="#0c1830" />
                    </Pressable>
                </View>
            </View>
        </View>
    );
}
