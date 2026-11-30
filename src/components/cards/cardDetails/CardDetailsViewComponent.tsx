import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CustomInputComponent from '@/components/common/CustomInputComponent';
import { showToastMessage } from '@/components/common/ToastMessagesComponent';
import {
    cardApis,
    useCardSensitiveDetailsMutation,
    useUpdateCardLimitsMutation,
    useUpdateCardStatusMutation,
} from '@/redux/features/card/cardApi';
import { useappDispatchType } from '@/redux/hooks/reduxHooks';
import type { CardDetailsType } from '@/types/cards/cardDetailsTypes';
import { validateLimitsHierarchy } from '@/utils/cardLimitsSchema';
import {
    extractApiErrorMessage,
    formatCurrencyAmount,
    formatDateTime,
    maskCardNumber,
} from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { zodResolver } from '@hookform/resolvers/zod';
import {
    AlertCircle,
    Ban,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Lock,
    Mail,
    RotateCcw,
    Save,
    Shield,
    Sliders,
    SlidersHorizontal,
    Snowflake,
    TrendingDown,
    TrendingUp,
    Wifi,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Controller, useForm, type SubmitHandler } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';
import { z } from 'zod';

interface CardDetailsViewComponentProps {
    card: CardDetailsType;
    userEmail: string;
    cardholderId: string;
}

const CARD_STATUS_STYLES: Record<string, { container: string; dot: string; text: string }> = {
    ACTIVE: {
        container: 'bg-[var(--color-status-success-bg)] border-[var(--color-status-success)]/30',
        dot: 'bg-[var(--color-status-success)]',
        text: 'text-[var(--color-status-success)]',
    },
    INACTIVE: {
        container: 'bg-[var(--color-status-danger-bg)] border-[var(--color-status-danger)]/30',
        dot: 'bg-[var(--color-status-danger)]',
        text: 'text-[var(--color-status-danger)]',
    },
    SUSPENDED: {
        container: 'bg-[var(--color-status-warning-bg)] border-[var(--color-status-warning)]/30',
        dot: 'bg-[var(--color-status-warning)]',
        text: 'text-[var(--color-status-warning)]',
    },
    FROZEN: {
        container: 'bg-[var(--color-status-warning-bg)] border-[var(--color-status-warning)]/30',
        dot: 'bg-[var(--color-status-warning)]',
        text: 'text-[var(--color-status-warning)]',
    },
    BLOCKED: {
        container: 'bg-[var(--color-status-danger-bg)] border-[var(--color-status-danger)]/30',
        dot: 'bg-[var(--color-status-danger)]',
        text: 'text-[var(--color-status-danger)]',
    },
};

function formatMonthYear(month?: number, year?: number): string {
    if (!month || !year) return '—';
    const date = new Date(year, month - 1, 1);
    return date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
}

const updateCardLimitsSchema = z
    .object({
        dailyLimit: z.string({ error: 'Daily limit is required' }).trim().min(1, 'Daily limit is required'),
        monthlyLimit: z.string({ error: 'Monthly limit is required' }).trim().min(1, 'Monthly limit is required'),
        yearlyLimit: z.string({ error: 'Yearly limit is required' }).trim().min(1, 'Yearly limit is required'),
    })
    .superRefine((data, ctx) => {
        validateLimitsHierarchy(ctx, data);
    });

type UpdateLimitsFormData = z.input<typeof updateCardLimitsSchema>;
type UpdateLimitsFormOutput = z.output<typeof updateCardLimitsSchema>;

export default function CardDetailsViewComponent({
    card,
    userEmail,
    cardholderId,
}: CardDetailsViewComponentProps) {
    const dispatch = useappDispatchType();

    const [isActionsOpen, setIsActionsOpen] = useState(true);
    const [isSpendingLimitsOpen, setIsSpendingLimitsOpen] = useState(false);
    const [isTransactionsOpen, setIsTransactionsOpen] = useState(false);
    const [isUpdateLimitsOpen, setIsUpdateLimitsOpen] = useState(false);

    const [mailSensitiveDetails, { isLoading: isMailingDetails }] =
        useCardSensitiveDetailsMutation();
    const [triggerUpdateStatus, { isLoading: isUpdatingStatus }] =
        useUpdateCardStatusMutation();
    const [triggerUpdateLimits, { isLoading: isUpdatingLimits }] =
        useUpdateCardLimitsMutation();
    const [updatingTargetStatus, setUpdatingTargetStatus] = useState<string | null>(null);

    const rawStatus = card.card_status || 'ACTIVE';
    const statusKey = rawStatus.toUpperCase();
    const isActive = statusKey === 'ACTIVE';
    const isInactive = statusKey === 'INACTIVE';
    const isFrozen = statusKey === 'FROZEN' || statusKey === 'SUSPENDED';
    const isBlocked = statusKey === 'BLOCKED' || statusKey === 'BLOCK';

    const statusStyle = CARD_STATUS_STYLES[statusKey] ?? {
        container: 'bg-[var(--color-app-subtle)] border-[var(--color-line)]',
        dot: 'bg-[var(--color-ink-muted)]',
        text: 'text-[var(--color-ink-muted)]',
    };

    const {
        control: limitsControl,
        handleSubmit: handleLimitsSubmit,
        reset: resetLimits,
        formState: { errors: limitsErrors },
    } = useForm<UpdateLimitsFormData, unknown, UpdateLimitsFormOutput>({
        resolver: zodResolver(updateCardLimitsSchema),
        mode: 'onTouched',
        reValidateMode: 'onChange',
        defaultValues: {
            dailyLimit: card.card_limits?.daily_limit?.$numberDecimal || '',
            monthlyLimit: card.card_limits?.monthly_limit?.$numberDecimal || '',
            yearlyLimit: card.card_limits?.yearly_limit?.$numberDecimal || '',
        },
    });

    useEffect(() => {
        resetLimits({
            dailyLimit: card.card_limits?.daily_limit?.$numberDecimal || '',
            monthlyLimit: card.card_limits?.monthly_limit?.$numberDecimal || '',
            yearlyLimit: card.card_limits?.yearly_limit?.$numberDecimal || '',
        });
    }, [card.card_limits, resetLimits]);

    const handleSendSensitiveDetails = async () => {
        try {
            const response = await mailSensitiveDetails({
                email: userEmail,
                cardDetails: {
                    cardId: card._id,
                    cardholderId,
                },
            }).unwrap();

            if (response?.status === 'SUCCESS') {
                showToastMessage({
                    type: 'success',
                    text2: 'Card sensitive details sent to your registered cardholder email successfully.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to dispatch card sensitive details. Please try again later.',
                });
            }
        } catch (err) {
            ShowInConsole('Card sensitive details error:', err);
            const errorMessage = extractApiErrorMessage(
                err,
                'Failed to dispatch card sensitive details. Please try again later.'
            );
            if (errorMessage.toLowerCase().includes('card and card details not found')) {
                showToastMessage({
                    type: 'error',
                    text2: 'Unable to fetch card sensitive details. Please try again later.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to dispatch card sensitive details. Please try again later.',
                });
            }
        }
    };

    const handleUpdateCardStatus = async (
        targetStatus: 'ACTIVE' | 'INACTIVE' | 'FROZEN' | 'BLOCKED'
    ) => {
        if (!userEmail || !cardholderId || !card._id) {
            showToastMessage({
                type: 'error',
                text2: 'Missing user or cardholder information. Please re-login.',
            });
            return;
        }

        try {
            setUpdatingTargetStatus(targetStatus);
            const response = await triggerUpdateStatus({
                email: userEmail,
                cardDetails: {
                    cardholderId,
                    cardId: card._id,
                    cardStatus: targetStatus,
                },
            }).unwrap();

            if (response?.status === 'SUCCESS' || response?.status === 'OK' || !response?.error) {
                const actionLabel =
                    targetStatus === 'ACTIVE' && isFrozen
                        ? 'unfrozen'
                        : targetStatus.toLowerCase();
                showToastMessage({
                    type: 'success',
                    text2: `Card status updated to ${actionLabel} successfully.`,
                });
                dispatch(
                    cardApis.util.invalidateTags([
                        { type: 'Card', id: 'DETAILS' },
                        { type: 'Card', id: 'LIST' },
                    ])
                );
            } else {
                showToastMessage({
                    type: 'error',
                    text2: response?.message || 'Failed to update card status.',
                });
            }
        } catch (err) {
            ShowInConsole('Update card status error:', err);
            const errorMessage = extractApiErrorMessage(
                err,
                'Failed to update card status. Please try again.'
            );
            if (errorMessage.toLowerCase().includes('card and card details not found')) {
                showToastMessage({
                    type: 'error',
                    text2: 'Unable to fetch card and card details.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to update card status. Please try again.',
                });
            }
        } finally {
            setUpdatingTargetStatus(null);
        }
    };

    const handleUpdateLimitsSubmit: SubmitHandler<UpdateLimitsFormOutput> = async (
        formData
    ) => {
        if (!userEmail || !cardholderId || !card._id) {
            showToastMessage({
                type: 'error',
                text2: 'Missing user or cardholder information. Please re-login.',
            });
            return;
        }

        try {
            const response = await triggerUpdateLimits({
                email: userEmail,
                cardDetails: {
                    cardholderId,
                    cardId: card._id,
                    cardLimits: {
                        dailyLimit: formData.dailyLimit.trim(),
                        monthlyLimit: formData.monthlyLimit.trim(),
                        yearlyLimit: formData.yearlyLimit.trim(),
                    },
                },
            }).unwrap();

            if (response?.status === 'SUCCESS' || response?.status === 'OK' || !response?.error) {
                showToastMessage({
                    type: 'success',
                    text2: 'Card spending limits updated successfully.',
                });
                dispatch(
                    cardApis.util.invalidateTags([
                        { type: 'Card', id: 'DETAILS' },
                        { type: 'Card', id: 'LIST' },
                    ])
                );
            } else {
                showToastMessage({
                    type: 'error',
                    text2: response?.message || 'Failed to update card limits.',
                });
            }
        } catch (err) {
            ShowInConsole('Update card limits error:', err);
            const errorMessage = extractApiErrorMessage(
                err,
                'Failed to update card limits. Please try again.'
            );
            const normalized = errorMessage.toLowerCase();

            if (normalized.includes('card and card details not found')) {
                showToastMessage({
                    type: 'error',
                    text2: 'Unable to fetch card and card details.',
                });
            } else if (
                normalized.includes('card limits can only be updated when the card is active state')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: 'Card limits can only be updated when the card is active.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to update card limits. Please try again.',
                });
            }
        }
    };

    const handleResetLimitsToCurrent = () => {
        resetLimits({
            dailyLimit: card.card_limits?.daily_limit?.$numberDecimal || '',
            monthlyLimit: card.card_limits?.monthly_limit?.$numberDecimal || '',
            yearlyLimit: card.card_limits?.yearly_limit?.$numberDecimal || '',
        });
    };

    return (
        <View className="w-full flex-col gap-4">
            {/* Visual Card Display */}
            <View className="w-full min-h-[200px] rounded-2xl bg-[#0c1830] p-5 border border-[#243452] justify-between shadow-sm">
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-3">
                        <View className="h-7 w-10 rounded-sm bg-[var(--color-gold)] items-center justify-center">
                            <View className="h-4 w-6 rounded-xs border border-[#0c1830]/40" />
                        </View>
                        <Wifi size={18} color="#cbd5e1" />
                    </View>
                    <Text className="text-sm font-bold uppercase tracking-widest text-[var(--color-gold-light)]">
                        {card.card_currency || 'USD'}
                    </Text>
                </View>

                <View className="my-5">
                    <Text className="text-xl font-semibold tracking-widest text-slate-100 font-mono">
                        {maskCardNumber(card.card_number)}
                    </Text>
                </View>

                <View className="flex-row items-end justify-between gap-2">
                    <View className="flex-1 flex-col gap-0.5">
                        <Text className="text-[10px] uppercase tracking-wider text-slate-400">
                            Cardholder
                        </Text>
                        <Text
                            numberOfLines={1}
                            className="text-xs font-semibold uppercase tracking-wide text-slate-100"
                        >
                            {card.name_on_card || 'Authorized Holder'}
                        </Text>
                    </View>

                    <View className="items-end flex-col gap-0.5">
                        <Text className="text-[10px] uppercase tracking-wider text-slate-400">
                            Type
                        </Text>
                        <Text className="text-xs font-bold uppercase text-[var(--color-gold-light)]">
                            {card.card_type || '--'}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Primary Overview & Sensitive Details */}
            <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-5 shadow-xs flex-col gap-4">
                <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-1">
                        <Text className="text-lg font-bold text-[var(--color-ink)]">
                            {card.name_on_card || 'Card Details'}
                        </Text>
                        <Text className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                            Issued on {formatDateTime(card.issued_date)}
                        </Text>
                    </View>

                    <View className={`flex-row items-center gap-1.5 rounded-full border px-3 py-1 ${statusStyle.container}`}>
                        <View className={`h-2 w-2 rounded-full ${statusStyle.dot}`} />
                        <Text className={`text-xs font-bold uppercase ${statusStyle.text}`}>
                            {rawStatus}
                        </Text>
                    </View>
                </View>

                <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-3">
                    <View className="flex-row items-center gap-3">
                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-2.5">
                            <Lock size={18} color="#d49a4d" />
                        </View>
                        <View className="flex-1 flex-col">
                            <Text className="text-xs font-bold text-[var(--color-ink)]">
                                Card Sensitive Details
                            </Text>
                            <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                Securely receive CVV, PIN, and full PAN via email
                            </Text>
                        </View>
                    </View>

                    <CustomButtonComponent
                        id="cardDetails-mailSensitiveDetails-btn"
                        variant="navy"
                        showButtonLoader={isMailingDetails}
                        onPress={() => void handleSendSensitiveDetails()}
                    >
                        <View className="flex-row items-center gap-2">
                            <Mail size={15} color="#ffffff" />
                            <Text className="text-xs font-semibold text-white">
                                Send Sensitive Details
                            </Text>
                        </View>
                    </CustomButtonComponent>
                </View>
            </View>

            {/* 1. Card Status & Controls */}
            <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-4 shadow-xs">
                <Pressable
                    onPress={() => setIsActionsOpen((prev) => !prev)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isActionsOpen }}
                    className="flex-row items-center justify-between gap-3"
                >
                    <View className="flex-row items-center gap-3 flex-1">
                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-2">
                            <SlidersHorizontal size={18} color="#d49a4d" />
                        </View>
                        <View className="flex-1">
                            <Text className="text-sm font-bold text-[var(--color-ink)]">
                                Card Status &amp; Controls
                            </Text>
                            <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                Freeze, activate, or permanently block card
                            </Text>
                        </View>
                    </View>

                    <View className="rounded-lg bg-[var(--color-app-subtle)] p-1.5">
                        {isActionsOpen ? (
                            <ChevronUp size={16} color="#4a5673" />
                        ) : (
                            <ChevronDown size={16} color="#4a5673" />
                        )}
                    </View>
                </Pressable>

                {isActionsOpen ? (
                    <View className="mt-4 pt-4 border-t border-[var(--color-line)] flex-col gap-3">
                        {isActive ? (
                            <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-3">
                                <View>
                                    <Text className="text-xs font-bold text-[var(--color-ink)]">
                                        Card is currently Active
                                    </Text>
                                    <Text className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                                        You can temporarily freeze transactions or permanently block this card.
                                    </Text>
                                </View>
                                <View className="flex-row items-center gap-2.5">
                                    <View className="flex-1">
                                        <CustomButtonComponent
                                            id="cardDetails-freezeCard-btn"
                                            variant="outline"
                                            onPress={() => void handleUpdateCardStatus('FROZEN')}
                                            disabled={isUpdatingStatus}
                                            showButtonLoader={
                                                isUpdatingStatus && updatingTargetStatus === 'FROZEN'
                                            }
                                        >
                                            <View className="flex-row items-center gap-1.5">
                                                <Snowflake size={14} color="#c47a1a" />
                                                <Text className="text-xs font-semibold text-[var(--color-status-warning)]">
                                                    Freeze Card
                                                </Text>
                                            </View>
                                        </CustomButtonComponent>
                                    </View>
                                    <View className="flex-1">
                                        <CustomButtonComponent
                                            id="cardDetails-blockCard-btn"
                                            variant="destructive"
                                            onPress={() => void handleUpdateCardStatus('BLOCKED')}
                                            disabled={isUpdatingStatus}
                                            showButtonLoader={
                                                isUpdatingStatus && updatingTargetStatus === 'BLOCKED'
                                            }
                                        >
                                            <View className="flex-row items-center gap-1.5">
                                                <Ban size={14} color="#ffffff" />
                                                <Text className="text-xs font-semibold text-white">
                                                    Block Card
                                                </Text>
                                            </View>
                                        </CustomButtonComponent>
                                    </View>
                                </View>
                            </View>
                        ) : null}

                        {isInactive ? (
                            <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-3">
                                <View>
                                    <Text className="text-xs font-bold text-[var(--color-ink)]">
                                        Card is currently Inactive
                                    </Text>
                                    <Text className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                                        Activate this card to enable payments and authorization.
                                    </Text>
                                </View>
                                <CustomButtonComponent
                                    id="cardDetails-activateCard-btn"
                                    variant="navy"
                                    onPress={() => void handleUpdateCardStatus('ACTIVE')}
                                    disabled={isUpdatingStatus}
                                    showButtonLoader={
                                        isUpdatingStatus && updatingTargetStatus === 'ACTIVE'
                                    }
                                >
                                    <View className="flex-row items-center gap-1.5">
                                        <CheckCircle2 size={15} color="#4ade80" />
                                        <Text className="text-xs font-semibold text-emerald-300">
                                            Activate Card
                                        </Text>
                                    </View>
                                </CustomButtonComponent>
                            </View>
                        ) : null}

                        {isFrozen ? (
                            <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-3">
                                <View>
                                    <Text className="text-xs font-bold text-[var(--color-ink)]">
                                        Card is currently Frozen
                                    </Text>
                                    <Text className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                                        Unfreeze card to resume transactions, or block permanently.
                                    </Text>
                                </View>
                                <View className="flex-row items-center gap-2.5">
                                    <View className="flex-1">
                                        <CustomButtonComponent
                                            id="cardDetails-unfreezeCard-btn"
                                            variant="navy"
                                            onPress={() => void handleUpdateCardStatus('ACTIVE')}
                                            disabled={isUpdatingStatus}
                                            showButtonLoader={
                                                isUpdatingStatus && updatingTargetStatus === 'ACTIVE'
                                            }
                                        >
                                            <View className="flex-row items-center gap-1.5">
                                                <CheckCircle2 size={14} color="#4ade80" />
                                                <Text className="text-xs font-semibold text-emerald-300">
                                                    Unfreeze Card
                                                </Text>
                                            </View>
                                        </CustomButtonComponent>
                                    </View>
                                    <View className="flex-1">
                                        <CustomButtonComponent
                                            id="cardDetails-blockCard-btn"
                                            variant="destructive"
                                            onPress={() => void handleUpdateCardStatus('BLOCKED')}
                                            disabled={isUpdatingStatus}
                                            showButtonLoader={
                                                isUpdatingStatus && updatingTargetStatus === 'BLOCKED'
                                            }
                                        >
                                            <View className="flex-row items-center gap-1.5">
                                                <Ban size={14} color="#ffffff" />
                                                <Text className="text-xs font-semibold text-white">
                                                    Block Card
                                                </Text>
                                            </View>
                                        </CustomButtonComponent>
                                    </View>
                                </View>
                            </View>
                        ) : null}

                        {isBlocked ? (
                            <View className="flex-row items-start gap-3 rounded-xl border border-[var(--color-status-danger)]/25 bg-[var(--color-status-danger-bg)] p-4">
                                <AlertCircle size={18} color="#b03333" />
                                <View className="flex-1 flex-col gap-0.5">
                                    <Text className="text-xs font-bold uppercase tracking-wider text-[var(--color-status-danger)]">
                                        Card is Permanently Blocked
                                    </Text>
                                    <Text className="text-xs leading-5 text-[var(--color-status-danger)]">
                                        This card has been blocked and cannot be unblocked, reactivated, or modified. Create a new card from Manage Cards if needed.
                                    </Text>
                                </View>
                            </View>
                        ) : null}
                    </View>
                ) : null}
            </View>

            {/* 2. Card Spending Limits */}
            <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-4 shadow-xs">
                <Pressable
                    onPress={() => setIsSpendingLimitsOpen((prev) => !prev)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isSpendingLimitsOpen }}
                    className="flex-row items-center justify-between gap-3"
                >
                    <View className="flex-row items-center gap-3 flex-1">
                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-2">
                            <Shield size={18} color="#d49a4d" />
                        </View>
                        <View className="flex-1">
                            <Text className="text-sm font-bold text-[var(--color-ink)]">
                                Card Spending Limits
                            </Text>
                            <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                Daily, monthly, and yearly allowances
                            </Text>
                        </View>
                    </View>

                    <View className="rounded-lg bg-[var(--color-app-subtle)] p-1.5">
                        {isSpendingLimitsOpen ? (
                            <ChevronUp size={16} color="#4a5673" />
                        ) : (
                            <ChevronDown size={16} color="#4a5673" />
                        )}
                    </View>
                </Pressable>

                {isSpendingLimitsOpen ? (
                    <View className="mt-4 pt-4 border-t border-[var(--color-line)] flex-col gap-3">
                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-row items-center justify-between">
                            <View>
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                    Daily Limit
                                </Text>
                                <Text className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                                    Max daily allowance
                                </Text>
                            </View>
                            <Text className="text-base font-bold text-[var(--color-ink)]">
                                ${formatCurrencyAmount(card.card_limits?.daily_limit)}
                            </Text>
                        </View>

                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-row items-center justify-between">
                            <View>
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                    Monthly Limit
                                </Text>
                                <Text className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                                    Max calendar monthly allowance
                                </Text>
                            </View>
                            <Text className="text-base font-bold text-[var(--color-ink)]">
                                ${formatCurrencyAmount(card.card_limits?.monthly_limit)}
                            </Text>
                        </View>

                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-row items-center justify-between">
                            <View>
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                    Yearly Limit
                                </Text>
                                <Text className="mt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                                    Max calendar annual allowance
                                </Text>
                            </View>
                            <Text className="text-base font-bold text-[var(--color-ink)]">
                                ${formatCurrencyAmount(card.card_limits?.yearly_limit)}
                            </Text>
                        </View>
                    </View>
                ) : null}
            </View>

            {/* 3. Transactions Overview */}
            <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-4 shadow-xs">
                <Pressable
                    onPress={() => setIsTransactionsOpen((prev) => !prev)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isTransactionsOpen }}
                    className="flex-row items-center justify-between gap-3"
                >
                    <View className="flex-row items-center gap-3 flex-1">
                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-2">
                            <TrendingUp size={18} color="#d49a4d" />
                        </View>
                        <View className="flex-1">
                            <Text className="text-sm font-bold text-[var(--color-ink)]">
                                Transactions Overview
                            </Text>
                            <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                Summary of daily, monthly, and annual spend
                            </Text>
                        </View>
                    </View>

                    <View className="rounded-lg bg-[var(--color-app-subtle)] p-1.5">
                        {isTransactionsOpen ? (
                            <ChevronUp size={16} color="#4a5673" />
                        ) : (
                            <ChevronDown size={16} color="#4a5673" />
                        )}
                    </View>
                </Pressable>

                {isTransactionsOpen ? (
                    <View className="mt-4 pt-4 border-t border-[var(--color-line)] flex-col gap-3">
                        {/* Daily Summary */}
                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-2.5">
                            <View className="flex-row items-center justify-between">
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                    Daily Summary
                                </Text>
                                <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                    {formatDateTime(card.daily_transaction?.date)}
                                </Text>
                            </View>
                            <View className="flex-row gap-3 pt-2 border-t border-[var(--color-line)]">
                                <View className="flex-1">
                                    <View className="flex-row items-center gap-1">
                                        <TrendingDown size={12} color="#b03333" />
                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">Debit</Text>
                                    </View>
                                    <Text className="mt-0.5 text-sm font-bold text-[var(--color-ink)]">
                                        ${formatCurrencyAmount(card.daily_transaction?.debit)}
                                    </Text>
                                </View>
                                <View className="flex-1">
                                    <View className="flex-row items-center gap-1">
                                        <TrendingUp size={12} color="#1f8a5b" />
                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">Credit</Text>
                                    </View>
                                    <Text className="mt-0.5 text-sm font-bold text-[var(--color-ink)]">
                                        ${formatCurrencyAmount(card.daily_transaction?.credit)}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* Monthly Summary */}
                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-2.5">
                            <View className="flex-row items-center justify-between">
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                    Monthly Summary
                                </Text>
                                <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                    {formatMonthYear(card.monthly_transaction?.month, card.monthly_transaction?.year)}
                                </Text>
                            </View>
                            <View className="flex-row gap-3 pt-2 border-t border-[var(--color-line)]">
                                <View className="flex-1">
                                    <View className="flex-row items-center gap-1">
                                        <TrendingDown size={12} color="#b03333" />
                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">Debit</Text>
                                    </View>
                                    <Text className="mt-0.5 text-sm font-bold text-[var(--color-ink)]">
                                        ${formatCurrencyAmount(card.monthly_transaction?.debit)}
                                    </Text>
                                </View>
                                <View className="flex-1">
                                    <View className="flex-row items-center gap-1">
                                        <TrendingUp size={12} color="#1f8a5b" />
                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">Credit</Text>
                                    </View>
                                    <Text className="mt-0.5 text-sm font-bold text-[var(--color-ink)]">
                                        ${formatCurrencyAmount(card.monthly_transaction?.credit)}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* Yearly Summary */}
                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-2.5">
                            <View className="flex-row items-center justify-between">
                                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                    Yearly Summary
                                </Text>
                                <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                    {card.yearly_transaction?.year || '—'}
                                </Text>
                            </View>
                            <View className="flex-row gap-3 pt-2 border-t border-[var(--color-line)]">
                                <View className="flex-1">
                                    <View className="flex-row items-center gap-1">
                                        <TrendingDown size={12} color="#b03333" />
                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">Debit</Text>
                                    </View>
                                    <Text className="mt-0.5 text-sm font-bold text-[var(--color-ink)]">
                                        ${formatCurrencyAmount(card.yearly_transaction?.debit)}
                                    </Text>
                                </View>
                                <View className="flex-1">
                                    <View className="flex-row items-center gap-1">
                                        <TrendingUp size={12} color="#1f8a5b" />
                                        <Text className="text-[11px] text-[var(--color-ink-muted)]">Credit</Text>
                                    </View>
                                    <Text className="mt-0.5 text-sm font-bold text-[var(--color-ink)]">
                                        ${formatCurrencyAmount(card.yearly_transaction?.credit)}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>
                ) : null}
            </View>

            {/* 4. Update Card Limits */}
            <View className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-4 shadow-xs">
                <Pressable
                    onPress={() => setIsUpdateLimitsOpen((prev) => !prev)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isUpdateLimitsOpen }}
                    className="flex-row items-center justify-between gap-3"
                >
                    <View className="flex-row items-center gap-3 flex-1">
                        <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-2">
                            <Sliders size={18} color="#d49a4d" />
                        </View>
                        <View className="flex-1">
                            <Text className="text-sm font-bold text-[var(--color-ink)]">
                                Update Card Limits
                            </Text>
                            <Text className="text-[11px] text-[var(--color-ink-muted)]">
                                Modify daily, monthly, and yearly thresholds
                            </Text>
                        </View>
                    </View>

                    <View className="rounded-lg bg-[var(--color-app-subtle)] p-1.5">
                        {isUpdateLimitsOpen ? (
                            <ChevronUp size={16} color="#4a5673" />
                        ) : (
                            <ChevronDown size={16} color="#4a5673" />
                        )}
                    </View>
                </Pressable>

                {isUpdateLimitsOpen ? (
                    <View className="mt-4 pt-4 border-t border-[var(--color-line)]">
                        {isBlocked ? (
                            <View className="flex-row items-start gap-2.5 rounded-xl border border-[var(--color-status-danger)]/25 bg-[var(--color-status-danger-bg)] p-4">
                                <AlertCircle size={16} color="#b03333" />
                                <Text className="flex-1 text-xs text-[var(--color-status-danger)]">
                                    Spending limits cannot be updated for blocked cards.
                                </Text>
                            </View>
                        ) : (
                            <View className="flex-col gap-4">
                                <Controller
                                    name="dailyLimit"
                                    control={limitsControl}
                                    render={({ field }) => (
                                        <CustomInputComponent
                                            id="updateLimits-input-dailyLimit"
                                            label="Daily Limit ($ USD)"
                                            placeholder="e.g. 1000.00"
                                            keyboardType="decimal-pad"
                                            fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                            value={field.value}
                                            onChangeText={field.onChange}
                                            onBlur={field.onBlur}
                                            error={limitsErrors?.dailyLimit?.message}
                                            hint="Min $10 — Max $10,000"
                                        />
                                    )}
                                />

                                <Controller
                                    name="monthlyLimit"
                                    control={limitsControl}
                                    render={({ field }) => (
                                        <CustomInputComponent
                                            id="updateLimits-input-monthlyLimit"
                                            label="Monthly Limit ($ USD)"
                                            placeholder="e.g. 5000.00"
                                            keyboardType="decimal-pad"
                                            fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                            value={field.value}
                                            onChangeText={field.onChange}
                                            onBlur={field.onBlur}
                                            error={limitsErrors?.monthlyLimit?.message}
                                            hint="Min $10 — Max $50,000 (Daily < Monthly)"
                                        />
                                    )}
                                />

                                <Controller
                                    name="yearlyLimit"
                                    control={limitsControl}
                                    render={({ field }) => (
                                        <CustomInputComponent
                                            id="updateLimits-input-yearlyLimit"
                                            label="Yearly Limit ($ USD)"
                                            placeholder="e.g. 50000.00"
                                            keyboardType="decimal-pad"
                                            fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                            value={field.value}
                                            onChangeText={field.onChange}
                                            onBlur={field.onBlur}
                                            error={limitsErrors?.yearlyLimit?.message}
                                            hint="Min $10 — Max $100,000 (Monthly < Yearly)"
                                        />
                                    )}
                                />

                                <View className="flex-row items-center gap-3 pt-2 border-t border-[var(--color-line)]">
                                    <View className="flex-1">
                                        <CustomButtonComponent
                                            id="updateLimits-reset-btn"
                                            variant="outline"
                                            onPress={handleResetLimitsToCurrent}
                                            disabled={isUpdatingLimits}
                                        >
                                            <View className="flex-row items-center gap-1.5">
                                                <RotateCcw size={14} color="#0c1830" />
                                                <Text className="text-xs font-semibold text-[var(--color-ink)]">
                                                    Reset
                                                </Text>
                                            </View>
                                        </CustomButtonComponent>
                                    </View>

                                    <View className="flex-1">
                                        <CustomButtonComponent
                                            id="updateLimits-submit-btn"
                                            variant="navy"
                                            onPress={() => void handleLimitsSubmit(handleUpdateLimitsSubmit)()}
                                            showButtonLoader={isUpdatingLimits}
                                        >
                                            <View className="flex-row items-center gap-1.5">
                                                <Save size={14} color="#ffffff" />
                                                <Text className="text-xs font-semibold text-white">
                                                    Save Limits
                                                </Text>
                                            </View>
                                        </CustomButtonComponent>
                                    </View>
                                </View>
                            </View>
                        )}
                    </View>
                ) : null}
            </View>
        </View>
    );
}
