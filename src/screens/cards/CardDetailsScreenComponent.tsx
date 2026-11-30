import CardDetailsViewComponent from '@/components/cards/cardDetails/CardDetailsViewComponent';
import CardTransactionsSectionComponent from '@/components/cards/cardholders/CardTransactionsSectionComponent';
import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import { useGetCardDetailSQuery } from '@/redux/features/card/cardApi';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectIsLoggingOut } from '@/redux/slice/appSession/appSessionSlice';
import {
    selectCardholderId,
    selectEmail,
    selectUserId,
} from '@/redux/slice/user/userSlice';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import { ROUTE_NAMES } from '@/routes/routeNames';
import type {
    CardDetailsResponseDataType,
    CardDetailsType,
} from '@/types/cards/cardDetailsTypes';
import { isNotFoundError } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CreditCard } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

export default function CardDetailsScreenComponent() {
    const router = useRouter();
    const dispatch = useappDispatchType();
    const { id } = useLocalSearchParams<{ id?: string | string[] }>();
    const cardId = Array.isArray(id) ? id[0] : id;

    const userEmail = useAppSelector(selectEmail);
    const userId = useAppSelector(selectUserId);
    const userCardholderId = useAppSelector(selectCardholderId);
    const isLoggingOut = useAppSelector(selectIsLoggingOut);

    useEffect(() => {
        if (!isLoggingOut && !cardId) {
            dispatch(
                setShowInfoBanner(
                    'Card id is unavailable. Please go back to the previous page.'
                )
            );
        }
    }, [cardId, dispatch, isLoggingOut]);

    useEffect(() => {
        if (!isLoggingOut && (!userEmail || !userId || !userCardholderId)) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary user details not present in session. Please re-login.'
                )
            );
        }
    }, [dispatch, isLoggingOut, userEmail, userId, userCardholderId]);

    const {
        data: getCardDetailsData,
        isLoading: getCardDetailsIsLoading,
        isFetching: getCardDetailsIsFetching,
        isError: getCardDetailsIsError,
        error: getCardDetailsError,
        refetch: refetchCardDetails,
    } = useGetCardDetailSQuery(
        {
            email: userEmail!,
            cardDetails: {
                cardholderId: userCardholderId!,
                cardId: cardId!,
            },
        },
        { skip: !userEmail || !userCardholderId || !cardId || isLoggingOut }
    );

    const cardsResponseData = getCardDetailsData?.data as
        | CardDetailsResponseDataType
        | undefined;
    const cardDetails = cardsResponseData?.cardDetails as
        | CardDetailsType
        | undefined;
    const hasCardDetails = Boolean(cardDetails && Object.keys(cardDetails).length > 0);
    const isCardNotFound = isNotFoundError(
        getCardDetailsIsError,
        getCardDetailsError
    );

    useEffect(() => {
        if (cardsResponseData && cardId) {
            ShowInConsole(`Card - ${cardId} Details`, cardsResponseData);
        }
    }, [cardId, cardsResponseData]);

    const [refreshing, setRefreshing] = useState(false);
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await refetchCardDetails();
        } catch {
            // Handled by RTK Query
        } finally {
            setRefreshing(false);
        }
    }, [refetchCardDetails]);

    const showPageLoader =
        !refreshing &&
        (getCardDetailsIsLoading ||
            (getCardDetailsIsFetching && !hasCardDetails && !isCardNotFound));

    if (isLoggingOut) {
        return <View className="flex-1 w-full bg-[var(--color-app)]" />;
    }

    return (
        <View className="flex-1 w-full bg-[var(--color-app)]">
            <KeyboardAwareScrollView
                bottomOffset={60}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                className="flex-1 w-full px-4 py-4"
                contentContainerStyle={{ paddingBottom: 48 }}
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
                <View className="mb-4 flex-col gap-2">
                    <Pressable
                        testID="cardDetails-back-btn"
                        onPress={() => router.push(ROUTE_NAMES.CARDS.MANAGE_CARDS as any)}
                        accessibilityRole="button"
                        className="self-start flex-row items-center gap-1.5 py-1"
                    >
                        <ArrowLeft size={16} color="#4a5673" />
                        <Text className="text-xs font-semibold text-[var(--color-ink-soft)]">
                            Back to Manage Cards
                        </Text>
                    </Pressable>

                    <Text className="text-xl font-bold tracking-tight text-[var(--color-ink)]">
                        Card Details
                    </Text>
                </View>

                {showPageLoader ? (
                    <View className="w-full min-h-[280px] items-center justify-center">
                        <CircleFadeLoaderComponent size={40} color="#d49a4d" />
                    </View>
                ) : hasCardDetails && !isCardNotFound && cardDetails ? (
                    <View className="w-full flex-col gap-5">
                        <CardDetailsViewComponent
                            card={cardDetails}
                            userEmail={userEmail || '--'}
                            cardholderId={userCardholderId || '--'}
                        />

                        <CardTransactionsSectionComponent
                            cardId={cardId!}
                            cardholderId={userCardholderId || ''}
                            userEmail={userEmail || ''}
                        />
                    </View>
                ) : (
                    <View className="w-full min-h-[280px] rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6 items-center justify-center shadow-xs">
                        <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-[var(--color-app-subtle)]">
                            <CreditCard size={24} color="#4a5673" strokeWidth={1.5} />
                        </View>

                        <Text className="text-center text-base font-bold text-[var(--color-ink)]">
                            Card details unavailable
                        </Text>
                        <Text className="mt-1.5 text-center text-xs leading-5 text-[var(--color-ink-soft)] max-w-[300px]">
                            The card details are no longer available in this session. Please return to Manage Cards and select the card again.
                        </Text>

                        <View className="mt-5 w-48">
                            <CustomButtonComponent
                                id="cardDetails-unavailable-back-btn"
                                label="Back to Manage Cards"
                                variant="navy"
                                onPress={() =>
                                    router.push(ROUTE_NAMES.CARDS.MANAGE_CARDS as any)
                                }
                            />
                        </View>
                    </View>
                )}
            </KeyboardAwareScrollView>
        </View>
    );
}
