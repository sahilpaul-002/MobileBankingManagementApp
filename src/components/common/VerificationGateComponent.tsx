import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CircleFadeLoaderComponent from '@/components/common/loaders/CircleFadeLoaderComponent';
import { useGetKycDetailsQuery } from '@/redux/features/kyc/kycApis';
import { useGetUserOnboardingDetailsQuery } from '@/redux/features/user/userApis';
import { useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectIsLoggingOut } from '@/redux/slice/appSession/appSessionSlice';
import { selectEmail } from '@/redux/slice/user/userSlice';
import { ROUTE_NAMES } from '@/routes/routeNames';
import { isKybApproved } from '@/utils/kybHelper';
import { isKycApproved } from '@/utils/kycHelper';
import { useRouter } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

interface VerificationGateComponentProps {
    children: ReactNode;
    featureName: string;
}

export default function VerificationGateComponent({
    children,
    featureName,
}: VerificationGateComponentProps) {
    const router = useRouter();
    const userEmail = useAppSelector(selectEmail);
    const isLoggingOut = useAppSelector(selectIsLoggingOut);

    const {
        data: kycData,
        isLoading: kycLoading,
        isError: kycError,
    } = useGetKycDetailsQuery(
        { email: userEmail! },
        { skip: !userEmail || isLoggingOut }
    );

    const {
        data: onboardingData,
        isLoading: onboardingLoading,
        isError: onboardingError,
    } = useGetUserOnboardingDetailsQuery(
        { email: userEmail! },
        { skip: !userEmail || isLoggingOut }
    );

    if (isLoggingOut) {
        return <View className="flex-1 w-full bg-[var(--color-app)]" />;
    }

    if (kycLoading || onboardingLoading) {
        return (
            <View className="flex-1 w-full items-center justify-center bg-[var(--color-app)]">
                <CircleFadeLoaderComponent size={40} color="#d49a4d" />
            </View>
        );
    }

    const kycApproved = !kycError && isKycApproved(kycData?.data);
    const kybApproved = !onboardingError && isKybApproved(onboardingData?.data);

    if (!kycApproved || !kybApproved) {
        return (
            <View className="flex-1 w-full bg-[var(--color-app)] p-6 items-center justify-center">
                <View className="w-full max-w-sm rounded-2xl border border-[var(--color-line)] bg-[var(--color-app-surface)] p-6 items-center shadow-xs">
                    <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-[var(--color-status-warning-bg)] border border-[var(--color-status-warning)]/30">
                        <ShieldAlert size={28} color="#c47a1a" />
                    </View>

                    <Text className="text-center text-lg font-bold text-[var(--color-ink)]">
                        Verification Required
                    </Text>

                    <Text className="mt-2 text-center text-xs leading-5 text-[var(--color-ink-soft)]">
                        Complete both KYC identity verification and Bank Details (KYB) verification to access {featureName}.
                    </Text>

                    <View className="mt-6 w-full flex-col gap-2.5">
                        {!kycApproved ? (
                            <CustomButtonComponent
                                id="verification-gate-kyc-btn"
                                label="Complete KYC Verification"
                                variant="navy"
                                onPress={() => router.push(ROUTE_NAMES.USER.VERIFICATION as any)}
                            />
                        ) : null}

                        {!kybApproved ? (
                            <CustomButtonComponent
                                id="verification-gate-kyb-btn"
                                label="Complete Bank Details"
                                variant={kycApproved ? 'navy' : 'outline'}
                                onPress={() => router.push(ROUTE_NAMES.USER.DETAILS as any)}
                            />
                        ) : null}
                    </View>
                </View>
            </View>
        );
    }

    return <>{children}</>;
}
