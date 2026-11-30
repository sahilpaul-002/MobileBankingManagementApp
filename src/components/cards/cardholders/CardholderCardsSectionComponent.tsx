import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import PaginationBarComponent, {
    type PaginationStateType,
} from '@/components/common/PaginationBarComponent';
import { useGetCardsQuery } from '@/redux/features/card/cardApi';
import { useappDispatchType } from '@/redux/hooks/reduxHooks';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import type {
    CardItemType,
    CardsListResponseDataType,
} from '@/types/cards/cardholderTypes';
import { isNotFoundError, maskCardNumber } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { CreditCard } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

interface CardholderCardsSectionComponentProps {
    cardholderId: string | null | undefined;
    userEmail: string;
}

const DEFAULT_PAGINATION: PaginationStateType = {
    pageIndex: 0,
    pageSize: 3,
};

const CARD_STATUS_STYLES: Record<string, { bg: string; text: string }> = {
    ACTIVE: { bg: 'bg-[var(--color-status-success-bg)]', text: 'text-[var(--color-status-success)]' },
    INACTIVE: { bg: 'bg-[var(--color-status-danger-bg)]', text: 'text-[var(--color-status-danger)]' },
    SUSPENDED: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    FROZEN: { bg: 'bg-[var(--color-status-warning-bg)]', text: 'text-[var(--color-status-warning)]' },
    BLOCKED: { bg: 'bg-[var(--color-status-danger-bg)]', text: 'text-[var(--color-status-danger)]' },
};

const CARD_TYPE_STYLES: Record<string, { bg: string; text: string }> = {
    VIRTUAL: { bg: 'bg-[var(--color-status-info-bg)]', text: 'text-[var(--color-status-info)]' },
    PHYSICAL: { bg: 'bg-[var(--color-gold-soft)]', text: 'text-[var(--color-status-warning)]' },
};

export default function CardholderCardsSectionComponent({
    cardholderId,
    userEmail,
}: CardholderCardsSectionComponentProps) {
    const dispatch = useappDispatchType();

    useEffect(() => {
        if (!cardholderId) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary cardholder(cardholder_id) details not present.'
                )
            );
        }
    }, [cardholderId, dispatch]);

    const [pagination, setPagination] = useState<PaginationStateType>(DEFAULT_PAGINATION);

    const {
        data: getCardsData,
        isLoading: getCardsIsLoading,
        isFetching: getCardsIsFetching,
        isError: getCardsIsError,
        error: getCardsError,
    } = useGetCardsQuery(
        {
            email: userEmail,
            cardholderId: cardholderId!,
            pageNumber: pagination.pageIndex + 1,
            pageSize: pagination.pageSize,
        },
        { skip: !userEmail || !cardholderId }
    );

    const cardsResponseData = getCardsData?.data as
        | CardsListResponseDataType
        | undefined;
    const cardsList: CardItemType[] =
        (cardsResponseData?.cards as CardItemType[] | undefined) ?? [];
    const totalCardsCount =
        cardsResponseData?.pagination?.total_records ?? cardsList.length ?? 0;
    const isCardsNotFound = isNotFoundError(getCardsIsError, getCardsError);

    useEffect(() => {
        if (cardsResponseData) {
            ShowInConsole(
                `Cardholder - ${cardholderId} Cards List`,
                cardsResponseData
            );
        }
    }, [cardholderId, cardsResponseData]);

    const isFetching = getCardsIsLoading || getCardsIsFetching;

    return (
        <View className="flex-col gap-3 pt-4 border-t border-[var(--color-line)]">
            <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                    — CARDS
                </Text>
                {totalCardsCount > 0 ? (
                    <Text className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                        {totalCardsCount} {totalCardsCount === 1 ? 'Card' : 'Cards'}
                    </Text>
                ) : null}
            </View>

            {isFetching ? (
                <View className="min-h-[110px] items-center justify-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4">
                    <CircleFadeLoaderComponent size={28} color="#0c1830" containerClassName="py-2 items-center justify-center" />
                </View>
            ) : isCardsNotFound || cardsList.length === 0 ? (
                <View className="min-h-[90px] items-center justify-center rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4">
                    <CreditCard size={20} color="#8a93a8" strokeWidth={1.5} />
                    <Text className="mt-2 text-xs font-semibold text-[var(--color-ink)]">
                        No cards found
                    </Text>
                    <Text className="mt-0.5 text-center text-[11px] text-[var(--color-ink-muted)]">
                        No cards have been issued for this cardholder yet.
                    </Text>
                </View>
            ) : (
                <View className="flex-col gap-2.5">
                    {cardsList.map((card) => {
                        const statusKey = card.card_status?.toUpperCase() || 'INACTIVE';
                        const typeKey = card.card_type?.toUpperCase() || 'VIRTUAL';
                        const statusStyle = CARD_STATUS_STYLES[statusKey] ?? {
                            bg: 'bg-[var(--color-app-surface)]',
                            text: 'text-[var(--color-ink-muted)]',
                        };
                        const typeStyle = CARD_TYPE_STYLES[typeKey] ?? {
                            bg: 'bg-[var(--color-app-surface)]',
                            text: 'text-[var(--color-ink-soft)]',
                        };

                        return (
                            <View
                                key={card._id}
                                className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-3 flex-col gap-2"
                            >
                                <View className="flex-row items-center justify-between gap-2">
                                    <Text className="text-xs font-semibold tracking-wider text-[var(--color-ink)] font-mono">
                                        {maskCardNumber(card.card_number)}
                                    </Text>
                                    <View className={`rounded-full px-2 py-0.5 ${statusStyle.bg}`}>
                                        <Text className={`text-[10px] font-bold uppercase ${statusStyle.text}`}>
                                            {card.card_status || 'UNKNOWN'}
                                        </Text>
                                    </View>
                                </View>

                                <View className="flex-row items-center justify-between pt-1.5 border-t border-[var(--color-line-faint)]">
                                    <Text
                                        numberOfLines={1}
                                        className="flex-1 mr-2 text-xs font-medium text-[var(--color-ink-muted)]"
                                    >
                                        {card.name_on_card || '—'}
                                    </Text>

                                    <View className="flex-row items-center gap-1.5">
                                        <View className={`rounded px-1.5 py-0.5 ${typeStyle.bg}`}>
                                            <Text className={`text-[10px] font-bold uppercase ${typeStyle.text}`}>
                                                {card.card_type || 'VIRTUAL'}
                                            </Text>
                                        </View>
                                        <View className="rounded border border-[var(--color-line)] bg-[var(--color-app-surface)] px-1.5 py-0.5">
                                            <Text className="text-[10px] font-bold uppercase text-[var(--color-gold)]">
                                                {card.card_currency || 'USD'}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        );
                    })}

                    <PaginationBarComponent
                        totalCount={totalCardsCount}
                        pagination={pagination}
                        onPaginationChange={setPagination}
                        pageSizeOptions={[3, 5, 10]}
                        compact
                        idPrefix="cardholderCards"
                    />
                </View>
            )}
        </View>
    );
}
