import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

export interface DateRange {
    fromDate: string;
    toDate: string;
}

interface CustomDateRangeFilterComponentProps {
    value: DateRange;
    onApply: (range: DateRange) => void;
    onClear: () => void;
    label?: string;
}

const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function parseIsoDate(value: string): Date | undefined {
    if (!value) return undefined;
    return new Date(`${value}T12:00:00`);
}

function formatDisplayDate(dateString: string): string {
    const date = parseIsoDate(dateString);
    if (!date) return '';
    return date.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

const PRESETS: { label: string; getRange: () => DateRange }[] = [
    {
        label: 'Today',
        getRange: () => {
            const today = toIsoDate(new Date());
            return { fromDate: today, toDate: today };
        },
    },
    {
        label: 'Last 7 days',
        getRange: () => {
            const to = new Date();
            const from = new Date();
            from.setDate(from.getDate() - 6);
            return { fromDate: toIsoDate(from), toDate: toIsoDate(to) };
        },
    },
    {
        label: 'Last 30 days',
        getRange: () => {
            const to = new Date();
            const from = new Date();
            from.setDate(from.getDate() - 29);
            return { fromDate: toIsoDate(from), toDate: toIsoDate(to) };
        },
    },
    {
        label: 'This month',
        getRange: () => {
            const now = new Date();
            const from = new Date(now.getFullYear(), now.getMonth(), 1);
            return { fromDate: toIsoDate(from), toDate: toIsoDate(now) };
        },
    },
];

export default function CustomDateRangeFilterComponent({
    value,
    onApply,
    onClear,
    label = 'Date range',
}: CustomDateRangeFilterComponentProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [draftFrom, setDraftFrom] = useState<string>(value.fromDate);
    const [draftTo, setDraftTo] = useState<string>(value.toDate);
    const [activeField, setActiveField] = useState<'from' | 'to'>('from');

    const today = useMemo(() => new Date(), []);
    const [viewYear, setViewYear] = useState(today.getFullYear());
    const [viewMonth, setViewMonth] = useState(today.getMonth());

    const isActive = Boolean(value.fromDate) && Boolean(value.toDate);
    const isApplyDisabled = !draftFrom || !draftTo;

    const handleOpen = () => {
        setDraftFrom(value.fromDate);
        setDraftTo(value.toDate);
        setActiveField('from');
        const target = parseIsoDate(value.fromDate) ?? new Date();
        setViewYear(target.getFullYear());
        setViewMonth(target.getMonth());
        setIsOpen(true);
    };

    const handlePresetClick = (range: DateRange) => {
        setDraftFrom(range.fromDate);
        setDraftTo(range.toDate);
    };

    const handleSelectDay = (selectedIso: string) => {
        if (activeField === 'from') {
            setDraftFrom(selectedIso);
            if (draftTo && selectedIso > draftTo) {
                setDraftTo('');
            }
            setActiveField('to');
        } else {
            if (draftFrom && selectedIso < draftFrom) {
                setDraftFrom(selectedIso);
                setDraftTo(draftFrom);
            } else {
                setDraftTo(selectedIso);
            }
        }
    };

    const handleApply = () => {
        if (!draftFrom || !draftTo) return;
        onApply({ fromDate: draftFrom, toDate: draftTo });
        setIsOpen(false);
    };

    const handleClearDraft = () => {
        setDraftFrom('');
        setDraftTo('');
        setActiveField('from');
    };

    const monthDays = useMemo(() => {
        const firstDay = new Date(viewYear, viewMonth, 1).getDay();
        const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
        const todayIso = toIsoDate(today);

        const cells: { day: number | null; iso: string | null; disabled: boolean }[] = [];
        for (let i = 0; i < firstDay; i++) {
            cells.push({ day: null, iso: null, disabled: true });
        }
        for (let d = 1; d <= totalDays; d++) {
            const iso = toIsoDate(new Date(viewYear, viewMonth, d, 12, 0, 0));
            cells.push({ day: d, iso, disabled: iso > todayIso });
        }
        return cells;
    }, [viewYear, viewMonth, today]);

    const isNextMonthDisabled =
        viewYear > today.getFullYear() ||
        (viewYear === today.getFullYear() && viewMonth >= today.getMonth());

    const handlePrevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear((y) => y - 1);
        } else {
            setViewMonth((m) => m - 1);
        }
    };

    const handleNextMonth = () => {
        if (isNextMonthDisabled) return;
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear((y) => y + 1);
        } else {
            setViewMonth((m) => m + 1);
        }
    };

    return (
        <>
            <Pressable
                testID="custom-date-range-filter-btn"
                onPress={handleOpen}
                accessibilityRole="button"
                accessibilityLabel={label}
                className={`flex-1 h-11 px-3.5 flex-row items-center justify-between rounded-xl border ${
                    isActive
                        ? 'border-[var(--color-gold)] bg-[var(--color-app-surface)]'
                        : 'border-[var(--color-line)] bg-[var(--color-app-surface)] active:bg-[var(--color-app-hover)]'
                }`}
            >
                <View className="flex-row items-center gap-2 flex-1 mr-1">
                    <CalendarIcon size={16} color={isActive ? '#d49a4d' : '#8a93a8'} />
                    <Text
                        numberOfLines={1}
                        className="text-xs font-medium text-[var(--color-ink)]"
                    >
                        {isActive
                            ? `${formatDisplayDate(value.fromDate)} - ${formatDisplayDate(value.toDate)}`
                            : label}
                    </Text>
                </View>

                {isActive ? (
                    <Pressable
                        onPress={() => {
                            onClear();
                            handleClearDraft();
                        }}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Clear date range"
                        className="rounded-full p-1"
                    >
                        <X size={14} color="#8a93a8" />
                    </Pressable>
                ) : null}
            </Pressable>

            <Modal
                animationType="fade"
                transparent
                visible={isOpen}
                onRequestClose={() => setIsOpen(false)}
            >
                <View className="flex-1 bg-black/50 justify-end">
                    <Pressable
                        className="flex-1"
                        onPress={() => setIsOpen(false)}
                        accessibilityRole="button"
                        accessibilityLabel="Close date range modal"
                    />

                    <View className="w-full max-h-[88%] rounded-t-3xl border-t border-[var(--color-line)] bg-[var(--color-app-surface)] p-5 pb-8 shadow-2xl">
                        {/* Handle Bar */}
                        <View className="mb-3 h-1.5 w-12 self-center rounded-full bg-[var(--color-line-strong)]" />

                        {/* Header */}
                        <View className="mb-4 flex-row items-center justify-between">
                            <Text className="text-lg font-bold text-[var(--color-navy)]">
                                Select Date Range
                            </Text>
                            <Pressable
                                onPress={() => setIsOpen(false)}
                                hitSlop={8}
                                className="rounded-full bg-[var(--color-app-subtle)] p-1.5"
                                accessibilityRole="button"
                                accessibilityLabel="Close dialog"
                            >
                                <X size={18} color="#0c1830" />
                            </Pressable>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false}>
                            {/* Quick Presets */}
                            <View className="mb-4 flex-row flex-wrap gap-2">
                                {PRESETS.map((preset) => {
                                    const range = preset.getRange();
                                    const isCurrent =
                                        draftFrom === range.fromDate && draftTo === range.toDate;
                                    return (
                                        <Pressable
                                            key={preset.label}
                                            onPress={() => handlePresetClick(range)}
                                            className={`rounded-lg border px-3 py-1.5 ${
                                                isCurrent
                                                    ? 'border-[var(--color-gold)] bg-[var(--color-gold-soft)]/40'
                                                    : 'border-[var(--color-line)] bg-[var(--color-app-subtle)]'
                                            }`}
                                        >
                                            <Text
                                                className={`text-xs font-semibold ${
                                                    isCurrent
                                                        ? 'text-[var(--color-navy)]'
                                                        : 'text-[var(--color-ink-soft)]'
                                                }`}
                                            >
                                                {preset.label}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>

                            {/* From / To Toggle Chips */}
                            <View className="mb-4 flex-row gap-2">
                                <Pressable
                                    onPress={() => setActiveField('from')}
                                    className={`flex-1 rounded-xl border p-3 ${
                                        activeField === 'from'
                                            ? 'border-[var(--color-gold)] bg-[var(--color-app-subtle)]'
                                            : 'border-[var(--color-line)] bg-[var(--color-app-surface)]'
                                    }`}
                                >
                                    <Text className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                        From Date
                                    </Text>
                                    <Text className="mt-0.5 text-xs font-bold text-[var(--color-ink)]">
                                        {draftFrom ? formatDisplayDate(draftFrom) : 'Select start'}
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => setActiveField('to')}
                                    className={`flex-1 rounded-xl border p-3 ${
                                        activeField === 'to'
                                            ? 'border-[var(--color-gold)] bg-[var(--color-app-subtle)]'
                                            : 'border-[var(--color-line)] bg-[var(--color-app-surface)]'
                                    }`}
                                >
                                    <Text className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                        To Date
                                    </Text>
                                    <Text className="mt-0.5 text-xs font-bold text-[var(--color-ink)]">
                                        {draftTo ? formatDisplayDate(draftTo) : 'Select end'}
                                    </Text>
                                </Pressable>
                            </View>

                            {/* Month Navigation */}
                            <View className="mb-3 flex-row items-center justify-between rounded-xl bg-[var(--color-app)] p-2">
                                <Pressable
                                    onPress={handlePrevMonth}
                                    hitSlop={8}
                                    className="rounded-lg p-2"
                                    accessibilityRole="button"
                                    accessibilityLabel="Previous month"
                                >
                                    <ChevronLeft size={18} color="#0c1830" />
                                </Pressable>

                                <Text className="text-sm font-bold text-[var(--color-navy)]">
                                    {MONTH_NAMES[viewMonth]} {viewYear}
                                </Text>

                                <Pressable
                                    onPress={handleNextMonth}
                                    disabled={isNextMonthDisabled}
                                    hitSlop={8}
                                    className={`rounded-lg p-2 ${isNextMonthDisabled ? 'opacity-20' : ''}`}
                                    accessibilityRole="button"
                                    accessibilityLabel="Next month"
                                >
                                    <ChevronRight size={18} color="#0c1830" />
                                </Pressable>
                            </View>

                            {/* Weekday Header */}
                            <View className="mb-1 flex-row justify-between">
                                {WEEK_DAYS.map((wd) => (
                                    <View key={wd} className="w-10 items-center justify-center">
                                        <Text className="text-xs font-bold text-[var(--color-ink-muted)]">
                                            {wd}
                                        </Text>
                                    </View>
                                ))}
                            </View>

                            {/* Days Grid */}
                            <View className="flex-row flex-wrap justify-between">
                                {monthDays.map((cell, idx) => {
                                    if (!cell.iso || cell.day === null) {
                                        return <View key={`empty-${idx}`} className="h-10 w-10 my-0.5" />;
                                    }

                                    const isEndpoint = cell.iso === draftFrom || cell.iso === draftTo;
                                    const isInRange =
                                        Boolean(draftFrom) &&
                                        Boolean(draftTo) &&
                                        cell.iso > draftFrom &&
                                        cell.iso < draftTo;

                                    return (
                                        <Pressable
                                            key={cell.iso}
                                            disabled={cell.disabled}
                                            onPress={() => cell.iso && handleSelectDay(cell.iso)}
                                            className={`my-0.5 h-10 w-10 items-center justify-center rounded-full ${
                                                isEndpoint
                                                    ? 'bg-[var(--color-navy)]'
                                                    : isInRange
                                                    ? 'bg-[var(--color-gold-soft)]'
                                                    : cell.disabled
                                                    ? 'opacity-25'
                                                    : ''
                                            }`}
                                        >
                                            <Text
                                                className={`text-xs font-semibold ${
                                                    isEndpoint
                                                        ? 'text-white font-bold'
                                                        : isInRange
                                                        ? 'text-[var(--color-navy)] font-bold'
                                                        : 'text-[var(--color-ink)]'
                                                }`}
                                            >
                                                {cell.day}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </ScrollView>

                        {/* Footer */}
                        <View className="mt-4 flex-row items-center gap-3 border-t border-[var(--color-line)] pt-4">
                            <View className="flex-1">
                                <CustomButtonComponent
                                    id="dateRange-clear-btn"
                                    label="Clear"
                                    variant="outline"
                                    onPress={handleClearDraft}
                                />
                            </View>
                            <View className="flex-1">
                                <CustomButtonComponent
                                    id="dateRange-apply-btn"
                                    label="Apply"
                                    variant="navy"
                                    disabled={isApplyDisabled}
                                    onPress={handleApply}
                                />
                            </View>
                        </View>
                    </View>
                </View>
            </Modal>
        </>
    );
}
