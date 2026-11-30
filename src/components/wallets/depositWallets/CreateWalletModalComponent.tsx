import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CustomSelectComponent from '@/components/common/CustomSelectComponent';
import { showToastMessage } from '@/components/common/ToastMessagesComponent';
import { useCreateWalletMutation } from '@/redux/features/wallet/walletApis';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectCardholderId, selectEmail } from '@/redux/slice/user/userSlice';
import { setShowErrorBanner } from '@/redux/slice/utility/utilitySlice';
import { extractApiErrorMessage } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { zodResolver } from '@hookform/resolvers/zod';
import { Info, X } from 'lucide-react-native';
import { Controller, useForm, useWatch, type SubmitHandler } from 'react-hook-form';
import { Modal, Pressable, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { z } from 'zod';

const WALLET_TYPE_OPTIONS = [
    { label: 'Fiat', value: 'FIAT' },
    { label: 'Crypto', value: 'CRYPTO' },
];

const CURRENCY_OPTIONS: Record<string, { label: string; value: string }[]> = {
    FIAT: [
        { label: 'USD', value: 'USD' },
        { label: 'SGD', value: 'SGD' },
        { label: 'EUR', value: 'EUR' },
    ],
    CRYPTO: [
        { label: 'USDT', value: 'USDT' },
        { label: 'USDC', value: 'USDC' },
    ],
};

const createWalletSchema = z.object({
    walletType: z.enum(['FIAT', 'CRYPTO'], {
        message: 'Wallet type is required',
    }),
    walletCurrency: z.string().min(1, 'Wallet currency is required'),
});

type CreateWalletFormData = z.infer<typeof createWalletSchema>;

interface CreateWalletModalComponentProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export default function CreateWalletModalComponent({
    isOpen,
    onClose,
    onSuccess,
}: CreateWalletModalComponentProps) {
    const dispatch = useappDispatchType();
    const userEmail = useAppSelector(selectEmail);
    const userCardholderId = useAppSelector(selectCardholderId);

    const [triggerCreateWallet, { isLoading: isSubmitting }] = useCreateWalletMutation();

    const {
        control,
        handleSubmit,
        reset,
        setValue,
        formState: { errors },
    } = useForm<CreateWalletFormData>({
        resolver: zodResolver(createWalletSchema),
        mode: 'onTouched',
        reValidateMode: 'onChange',
        defaultValues: {
            walletCurrency: '',
        },
    });

    const selectedWalletType = useWatch({ control, name: 'walletType' });
    const currencyOptions = selectedWalletType ? CURRENCY_OPTIONS[selectedWalletType] ?? [] : [];

    const handleClose = () => {
        if (isSubmitting) return;
        reset();
        onClose();
    };

    const handleFormSubmit: SubmitHandler<CreateWalletFormData> = async (formData) => {
        if (!userEmail || !userCardholderId) {
            dispatch(setShowErrorBanner('Necessary user details not found. Please re-login.'));
            return;
        }

        try {
            const result = await triggerCreateWallet({
                email: userEmail,
                cardholderId: userCardholderId,
                walletDetails: {
                    walletStatus: 'ACTIVE',
                    walletType: formData.walletType,
                    walletCurrency: formData.walletCurrency as 'USD' | 'SGD' | 'EUR' | 'USDT' | 'USDC',
                },
            }).unwrap();

            ShowInConsole('Create wallet response:', result);

            if (result?.status?.toUpperCase() !== 'SUCCESS') {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to create wallet. Please try again later.',
                });
                return;
            }

            showToastMessage({
                type: 'success',
                text2: 'Wallet created successfully.',
            });
            reset();
            onSuccess();
        } catch (err) {
            ShowInConsole('Create wallet error:', err);
            const errorMessage = extractApiErrorMessage(
                err,
                'Failed to create wallet. Please try again later.'
            );

            if (errorMessage.toLowerCase().includes('wallet already exists')) {
                showToastMessage({
                    type: 'error',
                    text2: 'Wallet already exists. Please try a different wallet.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to create wallet. Please try again later.',
                });
            }
        }
    };

    return (
        <Modal
            animationType="slide"
            transparent
            visible={isOpen}
            onRequestClose={handleClose}
        >
            <View className="flex-1 bg-black/60 justify-end">
                <Pressable
                    className="flex-1"
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close create wallet modal"
                />

                <View className="w-full max-h-[85%] rounded-t-3xl border-t border-[var(--color-line)] bg-[var(--color-app-surface)] shadow-2xl pb-6">
                    {/* Header */}
                    <View className="flex-row items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-app-subtle)] rounded-t-3xl px-6 py-4">
                        <View className="flex-1 mr-2">
                            <Text className="text-lg font-bold text-[var(--color-ink)]">
                                Create Wallet
                            </Text>
                            <Text className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                                Add a new deposit wallet to your account.
                            </Text>
                        </View>

                        <Pressable
                            onPress={handleClose}
                            disabled={isSubmitting}
                            className="h-8 w-8 items-center justify-center rounded-full bg-[var(--color-app-surface)] border border-[var(--color-line)]"
                            accessibilityRole="button"
                            accessibilityLabel="Close modal"
                        >
                            <X size={18} color="#0c1830" />
                        </Pressable>
                    </View>

                    {/* Body */}
                    <KeyboardAwareScrollView
                        bottomOffset={60}
                        keyboardShouldPersistTaps="handled"
                        keyboardDismissMode="on-drag"
                        className="px-6 py-5"
                        contentContainerStyle={{ paddingBottom: 24 }}
                        showsVerticalScrollIndicator={false}
                    >
                        <View className="flex-col gap-5">
                            {/* Info Banner */}
                            <View className="flex-row items-start gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4">
                                <Info size={16} color="#8a93a8" />
                                <Text className="flex-1 text-xs leading-5 text-[var(--color-ink-muted)]">
                                    Only one wallet can be created for each combination of wallet type and currency. For example, one{' '}
                                    <Text className="font-bold text-[var(--color-ink-soft)]">FIAT — USD</Text> wallet and one{' '}
                                    <Text className="font-bold text-[var(--color-ink-soft)]">CRYPTO — USDT</Text> wallet.
                                </Text>
                            </View>

                            {/* Wallet Type */}
                            <Controller
                                name="walletType"
                                control={control}
                                render={({ field }) => (
                                    <CustomSelectComponent
                                        id="createWallet-walletType"
                                        fieldLabel="Wallet Type"
                                        placeholder="Select wallet type"
                                        labels={WALLET_TYPE_OPTIONS}
                                        fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                        value={field.value ?? null}
                                        onChange={(val) => {
                                            field.onChange(val);
                                            setValue('walletCurrency', '');
                                        }}
                                        error={errors?.walletType?.message}
                                    />
                                )}
                            />

                            {/* Wallet Currency */}
                            <Controller
                                name="walletCurrency"
                                control={control}
                                render={({ field }) => (
                                    <CustomSelectComponent
                                        id="createWallet-walletCurrency"
                                        fieldLabel="Wallet Currency"
                                        placeholder={
                                            selectedWalletType
                                                ? 'Select wallet currency'
                                                : 'Select wallet type first'
                                        }
                                        labels={currencyOptions}
                                        fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                        value={field.value || null}
                                        onChange={field.onChange}
                                        error={errors?.walletCurrency?.message}
                                        disabled={!selectedWalletType}
                                    />
                                )}
                            />

                            {/* Footer Actions */}
                            <View className="mt-2 flex-row items-center gap-3 pt-4 border-t border-[var(--color-line)]">
                                <View className="flex-1">
                                    <CustomButtonComponent
                                        id="createWallet-cancel-btn"
                                        label="Cancel"
                                        variant="outline"
                                        onPress={handleClose}
                                        disabled={isSubmitting}
                                    />
                                </View>

                                <View className="flex-1">
                                    <CustomButtonComponent
                                        id="createWallet-submit-btn"
                                        label="Create Wallet"
                                        variant="navy"
                                        onPress={() => void handleSubmit(handleFormSubmit)()}
                                        showButtonLoader={isSubmitting}
                                    />
                                </View>
                            </View>
                        </View>
                    </KeyboardAwareScrollView>
                </View>
            </View>
        </Modal>
    );
}
