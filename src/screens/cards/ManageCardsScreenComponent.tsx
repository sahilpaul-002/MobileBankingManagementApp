import CreateCardModalComponent from '@/components/cards/manageCards/CreateCardModalComponent';
import ManageCardsListComponent from '@/components/cards/manageCards/ManageCardsListComponent';
import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import type { PaginationStateType } from '@/components/common/PaginationBarComponent';
import { useGetCardsQuery } from '@/redux/features/card/cardApi';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectIsLoggingOut } from '@/redux/slice/appSession/appSessionSlice';
import {
    selectCardholderId,
    selectEmail,
    selectIsAdmin,
    selectIsMasterAdmin,
    selectUserId,
} from '@/redux/slice/user/userSlice';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import type { CardItemType, CardsListResponseDataType } from '@/types/cards/manageCardsTypes';
import { isNotFoundError } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

const DEFAULT_PAGINATION: PaginationStateType = {
    pageIndex: 0,
    pageSize: 6,
};

export default function ManageCardsScreenComponent() {
    const router = useRouter();
    const dispatch = useappDispatchType();

    const isAdmin = useAppSelector(selectIsAdmin);
    const isMasterAdmin = useAppSelector(selectIsMasterAdmin);
    const canAccessCreateCard = isAdmin || isMasterAdmin;

    const userEmail = useAppSelector(selectEmail);
    const userId = useAppSelector(selectUserId);
    const userCardholderId = useAppSelector(selectCardholderId);
    const isLoggingOut = useAppSelector(selectIsLoggingOut);

    useEffect(() => {
        if (!isLoggingOut && (!userEmail || !userId || !userCardholderId)) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary user details not present in session. Please re-login.'
                )
            );
        }
    }, [dispatch, isLoggingOut, userEmail, userId, userCardholderId]);

    const [pagination, setPagination] = useState<PaginationStateType>(DEFAULT_PAGINATION);

    const {
        data: getCardsData,
        isLoading: getCardsIsLoading,
        isFetching: getCardsIsFetching,
        isError: getCardsIsError,
        error: getCardsError,
        refetch: refetchCards,
    } = useGetCardsQuery(
        {
            email: userEmail!,
            cardholderId: userCardholderId!,
            pageNumber: pagination.pageIndex + 1,
            pageSize: pagination.pageSize,
        },
        { skip: !userEmail || !userCardholderId || isLoggingOut }
    );

    const cardsResponseData = getCardsData?.data as
        | CardsListResponseDataType
        | undefined;
    const cardsList = (cardsResponseData?.cards as CardItemType[] | undefined) ?? [];
    const totalCardsCount = cardsResponseData?.pagination?.total_records ?? 0;
    const isCardsNotFound = isNotFoundError(getCardsIsError, getCardsError);

    useEffect(() => {
        if (cardsResponseData) {
            ShowInConsole('Cards list', cardsResponseData);
        }
    }, [cardsResponseData]);

    const [isCreateCardOpen, setIsCreateCardOpen] = useState(false);

    const handleSelectCard = (card: CardItemType) => {
        router.push({
            pathname: '/dashboard/cards/manageCards/[id]',
            params: { id: card._id },
        } as any);
    };

    const [refreshing, setRefreshing] = useState(false);
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await refetchCards();
        } catch {
            // Handled by RTK Query
        } finally {
            setRefreshing(false);
        }
    }, [refetchCards]);

    const showPageLoader =
        !refreshing &&
        (getCardsIsLoading ||
            (getCardsIsFetching && !cardsResponseData && !isCardsNotFound));

    if (isLoggingOut) {
        return <View className="flex-1 w-full bg-[var(--color-app)]" />;
    }

    return (
        <View className="flex-1 w-full bg-[var(--color-app)]">
            <ScrollView
                className="flex-1 w-full px-4 py-4"
                contentContainerStyle={{ paddingBottom: 40 }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#d49a4d"
                        colors={['#d49a4d', '#0c1830']}
                    />
                }
            >
                {/* Header */}
                <View className="mb-4 flex-row items-center justify-between gap-3">
                    <View className="flex-1">
                        <Text className="text-xl font-bold tracking-tight text-[var(--color-ink)]">
                            Manage Cards
                        </Text>
                        <Text className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                            Issue, inspect, and control virtual &amp; physical cards
                        </Text>
                    </View>

                    {canAccessCreateCard ? (
                        <View className="w-32">
                            <CustomButtonComponent
                                id="manageCardsPage-createCard-btn"
                                variant="navy"
                                onPress={() => setIsCreateCardOpen(true)}
                            >
                                <View className="flex-row items-center gap-1.5">
                                    <Plus size={14} color="#ffffff" />
                                    <Text className="text-xs font-semibold text-white">
                                        Create Card
                                    </Text>
                                </View>
                            </CustomButtonComponent>
                        </View>
                    ) : null}
                </View>

                {showPageLoader ? (
                    <View className="w-full min-h-[280px] items-center justify-center">
                        <CircleFadeLoaderComponent size={40} color="#d49a4d" />
                    </View>
                ) : (
                    <ManageCardsListComponent
                        cards={cardsList}
                        onSelectCard={handleSelectCard}
                        cardsNotFound={isCardsNotFound}
                        getCardsIsFetching={!refreshing && getCardsIsFetching}
                        totalCount={totalCardsCount}
                        pagination={pagination}
                        onPaginationChange={setPagination}
                    />
                )}
            </ScrollView>

            <CreateCardModalComponent
                isOpen={isCreateCardOpen}
                onClose={() => setIsCreateCardOpen(false)}
            />
        </View>
    );
}
