import AddCardholderModalComponent from '@/components/cards/cardholders/AddCardholderModalComponent';
import CardholderDetailsModalComponent from '@/components/cards/cardholders/CardholderDetailsModalComponent';
import CardholdersListComponent from '@/components/cards/cardholders/CardholdersListComponent';
import AdminAccessRequiredComponent from '@/components/common/AdminAccessRequiredComponent';
import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import type { PaginationStateType } from '@/components/common/PaginationBarComponent';
import { useGetCardholdersQuery } from '@/redux/features/cardholder/cardholdersApi';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectIsLoggingOut } from '@/redux/slice/appSession/appSessionSlice';
import {
    selectEmail,
    selectIsAdmin,
    selectIsMasterAdmin,
    selectUserId,
} from '@/redux/slice/user/userSlice';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import { ROUTE_NAMES } from '@/routes/routeNames';
import type {
    CardholderItemType,
    CardholdersListResponseDataType,
} from '@/types/cards/cardholderTypes';
import { isNotFoundError } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { Plus } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

const DEFAULT_PAGINATION: PaginationStateType = {
    pageIndex: 0,
    pageSize: 7,
};

export default function CardholdersScreenComponent() {
    const dispatch = useappDispatchType();

    const isAdmin = useAppSelector(selectIsAdmin);
    const isMasterAdmin = useAppSelector(selectIsMasterAdmin);
    const isAuthorizedAdmin = isAdmin || isMasterAdmin;

    const userEmail = useAppSelector(selectEmail);
    const userId = useAppSelector(selectUserId);
    const isLoggingOut = useAppSelector(selectIsLoggingOut);

    useEffect(() => {
        if (!isLoggingOut && (!userEmail || !userId)) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary user details not present in session. Please re-login.'
                )
            );
        }
    }, [dispatch, isLoggingOut, userEmail, userId]);

    const [pagination, setPagination] = useState<PaginationStateType>(DEFAULT_PAGINATION);

    const {
        data: getCardholdersData,
        isLoading: getCardholdersIsLoading,
        isFetching: getCardholdersIsFetching,
        isError: getCardholdersIsError,
        error: getCardholdersError,
        refetch: refetchCardholders,
    } = useGetCardholdersQuery(
        {
            email: userEmail!,
            pageNumber: pagination.pageIndex + 1,
            pageSize: pagination.pageSize,
        },
        { skip: !userEmail || !isAuthorizedAdmin || isLoggingOut }
    );

    const cardholdersResponseData = getCardholdersData?.data as
        | CardholdersListResponseDataType
        | undefined;
    const cardholdersList =
        (cardholdersResponseData?.cardholders as CardholderItemType[] | undefined) ?? [];
    const totalCardholderCount =
        cardholdersResponseData?.pagination?.total_records ?? 0;
    const isCardholdersNotFound = isNotFoundError(
        getCardholdersIsError,
        getCardholdersError
    );

    useEffect(() => {
        if (cardholdersResponseData) {
            ShowInConsole('Cardholders list', cardholdersResponseData);
        }
    }, [cardholdersResponseData]);

    const [selectedCardholder, setSelectedCardholder] =
        useState<CardholderItemType | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const handleSelectCardholder = (item: CardholderItemType) => {
        setSelectedCardholder(item);
        setIsDetailsOpen(true);
    };

    const handleCloseDetails = () => {
        setIsDetailsOpen(false);
        setSelectedCardholder(null);
    };

    const [refreshing, setRefreshing] = useState(false);
    const onRefresh = useCallback(async () => {
        if (!isAuthorizedAdmin) return;
        setRefreshing(true);
        try {
            await refetchCardholders();
        } catch {
            // Handled by RTK Query
        } finally {
            setRefreshing(false);
        }
    }, [isAuthorizedAdmin, refetchCardholders]);

    const showPageLoader =
        !refreshing &&
        (getCardholdersIsLoading ||
            (getCardholdersIsFetching &&
                !cardholdersResponseData &&
                !isCardholdersNotFound));

    if (isLoggingOut) {
        return <View className="flex-1 w-full bg-[var(--color-app)]" />;
    }

    if (!isAuthorizedAdmin) {
        return (
            <AdminAccessRequiredComponent
                description="Company cardholders management is restricted to users with administrator privileges."
                buttonLabel="Go to Manage Cards"
                redirectHref={ROUTE_NAMES.CARDS.MANAGE_CARDS}
                testId="cardholders-restricted-back-btn"
            />
        );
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
                            Company Cardholders
                        </Text>
                        <Text className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                            Onboard and manage employee cardholders
                        </Text>
                    </View>

                    <View className="w-36">
                        <CustomButtonComponent
                            id="cardholdersPage-addCardholder-btn"
                            variant="navy"
                            onPress={() => setIsAddModalOpen(true)}
                        >
                            <View className="flex-row items-center gap-1.5">
                                <Plus size={14} color="#ffffff" />
                                <Text className="text-xs font-semibold text-white">
                                    Add Cardholder
                                </Text>
                            </View>
                        </CustomButtonComponent>
                    </View>
                </View>

                {showPageLoader ? (
                    <View className="w-full min-h-[280px] items-center justify-center">
                        <CircleFadeLoaderComponent size={40} color="#d49a4d" />
                    </View>
                ) : (
                    <CardholdersListComponent
                        cardholders={cardholdersList}
                        onSelectCardholder={handleSelectCardholder}
                        cardholdersNotFound={isCardholdersNotFound}
                        getCardholdersIsFetching={!refreshing && getCardholdersIsFetching}
                        totalCount={totalCardholderCount}
                        pagination={pagination}
                        onPaginationChange={setPagination}
                    />
                )}
            </ScrollView>

            <CardholderDetailsModalComponent
                isOpen={isDetailsOpen}
                onClose={handleCloseDetails}
                cardholder={selectedCardholder}
            />

            <AddCardholderModalComponent
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
            />
        </View>
    );
}
