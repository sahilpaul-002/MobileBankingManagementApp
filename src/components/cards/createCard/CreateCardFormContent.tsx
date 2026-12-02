import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CustomInputComponent from '@/components/common/CustomInputComponent';
import CustomSelectComponent from '@/components/common/CustomSelectComponent';
import { showToastMessage } from '@/components/common/ToastMessagesComponent';
import { useCreateCardMutation } from '@/redux/features/card/cardApi';
import { useappDispatchType } from '@/redux/hooks/reduxHooks';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import type { MerchantCategoryType } from '@/types/cards/cardDetailsTypes';
import {
    createCardFormSchema,
    type CreateCardFormInput,
    type CreateCardFormOutput,
} from '@/utils/cardLimitsSchema';
import { extractApiErrorMessage } from '@/utils/formatters';
import ShowInConsole from '@/utils/ShowInConsole';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react-native';
import { Controller, useForm, type SubmitHandler } from 'react-hook-form';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import CardLimitsFieldsComponent from './CardLimitsFieldsComponent';
import MerchantCategorySelectorComponent, {
    MerchantCategoriesPickerView,
} from './MerchantCategorySelectorComponent';

const CARD_TYPE_OPTIONS = ['VIRTUAL', 'PHYSICAL'];

interface CreateCardFormContentProps {
    targetEmail: string | null;
    targetCardholderId: string | null | undefined;
    defaultNameOnCard?: string;
    cardholderSummary?: {
        fullName: string;
        email: string;
        cardholderId?: string | null;
    } | null;
    isCategoryPickerOpen: boolean;
    onOpenCategoryPicker: () => void;
    onCloseCategoryPicker: () => void;
    onCancel: () => void;
    onSuccess: () => void;
}

export default function CreateCardFormContent({
    targetEmail,
    targetCardholderId,
    defaultNameOnCard = '',
    cardholderSummary = null,
    isCategoryPickerOpen,
    onOpenCategoryPicker,
    onCloseCategoryPicker,
    onCancel,
    onSuccess,
}: CreateCardFormContentProps) {
    const dispatch = useappDispatchType();
    const [triggerCreateCard, { isLoading: isCreatingCard }] = useCreateCardMutation();

    const {
        control,
        handleSubmit,
        reset,
        setValue,
        getValues,
        formState: { errors },
    } = useForm<CreateCardFormInput, unknown, CreateCardFormOutput>({
        resolver: zodResolver(createCardFormSchema),
        mode: 'onTouched',
        reValidateMode: 'onChange',
        defaultValues: {
            nameOnCard: defaultNameOnCard,
            cardType: 'VIRTUAL',
            cardCurrency: 'USD',
            cardLimits: {
                dailyLimit: '',
                monthlyLimit: '',
                yearlyLimit: '',
            },
            merchantCategories: [],
        },
    });

    const handleFormSubmit: SubmitHandler<CreateCardFormOutput> = async (formData) => {
        if (!targetEmail || !targetCardholderId) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary cardholder details not present. Please re-login or try again.'
                )
            );
            showToastMessage({
                type: 'error',
                text2: 'Missing user or cardholder information. Please re-login.',
            });
            return;
        }

        const dailyLimit = formData.cardLimits.dailyLimit?.trim();
        const monthlyLimit = formData.cardLimits.monthlyLimit?.trim();
        const yearlyLimit = formData.cardLimits.yearlyLimit?.trim();
        const hasCardLimits = Boolean(dailyLimit || monthlyLimit || yearlyLimit);

        const merchantCategories = formData.merchantCategories ?? [];
        const hasMerchantCategories = merchantCategories.length > 0;

        try {
            await triggerCreateCard({
                email: targetEmail,
                cardDetails: {
                    cardholderId: targetCardholderId,
                    nameOnCard: formData.nameOnCard.trim(),
                    cardType: formData.cardType,
                    cardCurrency: 'USD',
                    ...(hasCardLimits && {
                        cardLimits: {
                            dailyLimit: dailyLimit!,
                            monthlyLimit: monthlyLimit!,
                            yearlyLimit: yearlyLimit!,
                        },
                    }),
                    ...(hasMerchantCategories && {
                        merchantCategories: merchantCategories as MerchantCategoryType[],
                    }),
                },
            }).unwrap();

            showToastMessage({
                type: 'success',
                text2: 'Card created successfully.',
            });
            reset();
            onSuccess();
        } catch (err) {
            ShowInConsole('Create card error:', err);
            const errorMessage = extractApiErrorMessage(
                err,
                'Failed to create card. Please try again later.'
            );
            const normalized = errorMessage.toLowerCase();

            if (
                normalized.includes('user usd wallet not found') ||
                normalized.includes('usd wallet does not exist')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: 'USD wallet does not exist. Please create USD wallet first and try again.',
                });
            } else if (
                normalized.includes('insufficient available balance in usd wallet') ||
                normalized.includes('insufficient usd wallet')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: 'Insufficient USD wallet available balance. Please add funds to USD wallet first and try again.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to create card. Please try again later.',
                });
            }
        }
    };

    if (isCategoryPickerOpen) {
        return (
            <MerchantCategoriesPickerView
                selectedCategories={getValues('merchantCategories') ?? []}
                onApply={(categories) => {
                    setValue('merchantCategories', categories, {
                        shouldValidate: true,
                        shouldDirty: true,
                    });
                    onCloseCategoryPicker();
                }}
                onCancel={onCloseCategoryPicker}
            />
        );
    }

    return (
        <KeyboardAwareScrollView
            bottomOffset={60}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            className="flex-1 px-6 py-4"
            contentContainerStyle={{ paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
        >
            <View className="flex-col gap-4">
                {cardholderSummary ? (
                    <View className="rounded-xl border border-[var(--color-line)] bg-[var(--color-app-subtle)] p-4 flex-col gap-1.5">
                        <View className="flex-row items-center justify-between">
                            <Text className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                                Cardholder
                            </Text>
                            <View className="rounded border border-[var(--color-line)] bg-[var(--color-app-surface)] px-2 py-0.5">
                                <Text className="text-[10px] font-bold uppercase text-[var(--color-gold)]">
                                    {cardholderSummary.cardholderId ?? '—'}
                                </Text>
                            </View>
                        </View>
                        <Text className="text-sm font-bold text-[var(--color-ink)]">
                            {cardholderSummary.fullName}
                        </Text>
                        <Text className="text-xs text-[var(--color-ink-muted)]">
                            {cardholderSummary.email}
                        </Text>
                    </View>
                ) : null}

                {/* Name on Card */}
                <Controller
                    name="nameOnCard"
                    control={control}
                    render={({ field }) => (
                        <CustomInputComponent
                            id="createCard-input-nameOnCard"
                            label="Name on Card"
                            placeholder="e.g. John Doe"
                            fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                            value={field.value}
                            onChangeText={field.onChange}
                            onBlur={field.onBlur}
                            error={errors?.nameOnCard?.message}
                        />
                    )}
                />

                {/* Card Type */}
                <Controller
                    name="cardType"
                    control={control}
                    render={({ field }) => (
                        <CustomSelectComponent
                            id="createCard-select-cardType"
                            fieldLabel="Card Type"
                            placeholder="Select Card Type"
                            labels={CARD_TYPE_OPTIONS}
                            fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                            value={field.value}
                            onChange={field.onChange}
                            error={errors?.cardType?.message}
                        />
                    )}
                />

                {/* Card Currency (Fixed USD) */}
                <CustomInputComponent
                    id="createCard-input-cardCurrency"
                    label="Card Currency"
                    value="USD"
                    editable={false}
                    placeholder="USD"
                    fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                    inputClassname="bg-[var(--color-app-subtle)] text-[var(--color-ink-muted)] font-mono"
                    hint="* Card currency must be USD"
                />

                {/* Spending Limits */}
                <CardLimitsFieldsComponent control={control} errors={errors} />

                {/* Merchant Categories */}
                <Controller
                    name="merchantCategories"
                    control={control}
                    render={({ field }) => (
                        <MerchantCategorySelectorComponent
                            value={field.value ?? []}
                            onChange={field.onChange}
                            onOpenPicker={onOpenCategoryPicker}
                            error={errors?.merchantCategories?.message}
                        />
                    )}
                />

                {/* Footer Actions */}
                <View className="mt-2 flex-row items-center gap-3 pt-4 pb-2 border-t border-[var(--color-line)]">
                    <View className="flex-1">
                        <CustomButtonComponent
                            id="createCard-cancel-btn"
                            label="Cancel"
                            variant="outline"
                            onPress={() => {
                                reset();
                                onCancel();
                            }}
                            disabled={isCreatingCard}
                        />
                    </View>

                    <View className="flex-1">
                        <CustomButtonComponent
                            id="createCard-submit-btn"
                            variant="navy"
                            onPress={() => void handleSubmit(handleFormSubmit)()}
                            showButtonLoader={isCreatingCard}
                        >
                            <View className="flex-row items-center gap-1.5">
                                <Plus size={15} color="#ffffff" />
                                <Text className="text-sm font-semibold text-white">
                                    Create Card
                                </Text>
                            </View>
                        </CustomButtonComponent>
                    </View>
                </View>
            </View>
        </KeyboardAwareScrollView>
    );
}
