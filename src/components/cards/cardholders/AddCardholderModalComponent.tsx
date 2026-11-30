import CustomButtonComponent from '@/components/common/CustomButtonComponent';
import CustomDatePickerComponent from '@/components/common/CustomDatePickerComponent';
import CustomInputComponent from '@/components/common/CustomInputComponent';
import CustomSelectComponent from '@/components/common/CustomSelectComponent';
import { showToastMessage } from '@/components/common/ToastMessagesComponent';
import { useAddCardholderMutation } from '@/redux/features/cardholder/cardholdersApi';
import { useappDispatchType, useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectEmail, selectUserId } from '@/redux/slice/user/userSlice';
import { setShowInfoBanner } from '@/redux/slice/utility/utilitySlice';
import { extractApiErrorMessage } from '@/utils/formatters';
import mobileCountryCodesLists from '@/utils/mobileCountryCodesList';
import ShowInConsole from '@/utils/ShowInConsole';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus, X } from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { Controller, useForm, type SubmitHandler } from 'react-hook-form';
import { Modal, Pressable, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { z } from 'zod';

const addCardholderSchema = z
    .object({
        email: z
            .string({ error: 'Email is required and must be a string' })
            .trim()
            .min(1, 'Email is required')
            .max(100, 'Email cannot exceed 100 characters')
            .email('Invalid email format'),
        fullName: z
            .string({ error: 'Full name is required and must be a string' })
            .trim()
            .min(3, 'Full name must be at least 3 characters')
            .max(100, 'Full name cannot exceed 100 characters')
            .regex(
                /^[A-Za-z0-9\s.'-]+$/,
                "Full name can only contain letters, numbers, spaces, dots (.), apostrophes ('), and hyphens (-)"
            ),
        mobileCountryCode: z
            .string({ error: 'Mobile country code is required' })
            .trim()
            .min(1, 'Mobile country code is required')
            .regex(/^\+\d{1,4}$/, 'Invalid mobile country code (Example: +91)'),
        mobileCountryName: z
            .string({ error: 'Mobile country name is required' })
            .trim()
            .min(2, 'Mobile country name must be at least 2 characters')
            .regex(/^[A-Za-z]+$/, 'Mobile country name can contain only alphabets'),
        phoneNumber: z
            .string({ error: 'Phone number is required and must be a string' })
            .trim()
            .min(4, 'Phone number must be at least 4 digits')
            .max(15, 'Phone number cannot exceed 15 digits')
            .regex(/^\d{4,15}$/, 'Phone number must be 4–15 digits'),
        dateOfBirth: z
            .date({
                error: (issue) =>
                    issue.input === undefined
                        ? 'Date of birth is required'
                        : 'Invalid date of birth',
            })
            .refine(
                (date) => {
                    const today = new Date();
                    const minDate = new Date(
                        today.getFullYear() - 18,
                        today.getMonth(),
                        today.getDate()
                    );
                    return date <= minDate;
                },
                { message: 'You must be at least 18 years old' }
            ),
        gender: z.enum(['MALE', 'FEMALE'], {
            error: 'Please select a gender',
        }),
    })
    .strict();

type AddCardholderFormInput = z.input<typeof addCardholderSchema>;
type AddCardholderFormOutput = z.output<typeof addCardholderSchema>;

interface AddCardholderModalComponentProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function AddCardholderModalComponent({
    isOpen,
    onClose,
}: AddCardholderModalComponentProps) {
    const dispatch = useappDispatchType();
    const userEmail = useAppSelector(selectEmail);
    const userId = useAppSelector(selectUserId);

    useEffect(() => {
        if (isOpen && (!userEmail || !userId)) {
            dispatch(
                setShowInfoBanner(
                    'Application facing issue, necessary user details not present in session. Please re-login.'
                )
            );
        }
    }, [isOpen, userEmail, userId, dispatch]);

    const { mobileDialCodes, mobileCountryCodes } = useMemo(() => {
        const list = mobileCountryCodesLists();
        return {
            mobileDialCodes: list.map((item) => ({
                label: item.country,
                value: item.code,
            })),
            mobileCountryCodes: list.map((item) => ({
                label: item.name,
                value: item.country,
            })),
        };
    }, []);

    const [triggerAddCardholder, { isLoading: addCardholderIsLoading }] =
        useAddCardholderMutation();

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<AddCardholderFormInput, unknown, AddCardholderFormOutput>({
        resolver: zodResolver(addCardholderSchema),
        mode: 'onTouched',
        reValidateMode: 'onChange',
        defaultValues: {
            email: '',
            fullName: '',
            mobileCountryCode: '',
            mobileCountryName: '',
            phoneNumber: '',
            gender: 'MALE',
        },
    });

    const handleClose = () => {
        if (addCardholderIsLoading) return;
        reset();
        onClose();
    };

    const handleFormSubmit: SubmitHandler<AddCardholderFormOutput> = async (
        formData
    ) => {
        if (!userEmail) {
            showToastMessage({
                type: 'error',
                text2: 'Missing user session email. Please re-login.',
            });
            return;
        }

        try {
            await triggerAddCardholder({
                email: userEmail,
                cardholderDetails: {
                    email: formData.email.trim(),
                    fullName: formData.fullName.trim(),
                    mobileCountryCode: formData.mobileCountryCode,
                    mobileCountryName: formData.mobileCountryName,
                    phoneNumber: formData.phoneNumber.trim(),
                    dateOfBirth: formData.dateOfBirth.toISOString(),
                    gender: formData.gender,
                },
            }).unwrap();

            showToastMessage({
                type: 'success',
                text2: 'Cardholder added successfully.',
            });
            reset();
            onClose();
        } catch (err) {
            ShowInConsole('Add cardholder error:', err);
            const errorMessage = extractApiErrorMessage(
                err,
                'Failed to add cardholder. Please try again later.'
            );

            if (
                errorMessage
                    .toLowerCase()
                    .includes('cardholder with this email already exists')
            ) {
                showToastMessage({
                    type: 'error',
                    text2: 'Cardholder with this email already exists.',
                });
            } else {
                showToastMessage({
                    type: 'error',
                    text2: 'Failed to add cardholder. Please try again later.',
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
                    accessibilityLabel="Close add cardholder modal"
                />

                <View className="w-full max-h-[90%] rounded-t-3xl border-t border-[var(--color-line)] bg-[var(--color-app-surface)] shadow-2xl pb-6">
                    {/* Header */}
                    <View className="flex-row items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-app-subtle)] rounded-t-3xl px-6 py-4">
                        <View className="flex-1 mr-2">
                            <Text className="text-lg font-bold text-[var(--color-ink)]">
                                Add Cardholder
                            </Text>
                            <Text className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                                Enter the details below to create a new cardholder.
                            </Text>
                        </View>

                        <Pressable
                            onPress={handleClose}
                            disabled={addCardholderIsLoading}
                            className="h-8 w-8 items-center justify-center rounded-full bg-[var(--color-app-surface)] border border-[var(--color-line)]"
                            accessibilityRole="button"
                            accessibilityLabel="Close modal"
                        >
                            <X size={18} color="#0c1830" />
                        </Pressable>
                    </View>

                    {/* Form */}
                    <KeyboardAwareScrollView
                        bottomOffset={60}
                        keyboardShouldPersistTaps="handled"
                        keyboardDismissMode="on-drag"
                        className="px-6 py-4"
                        contentContainerStyle={{ paddingBottom: 32 }}
                        showsVerticalScrollIndicator={false}
                    >
                        <View className="flex-col gap-4">
                            <Controller
                                name="fullName"
                                control={control}
                                render={({ field }) => (
                                    <CustomInputComponent
                                        id="addCardholder-input-fullName"
                                        label="Full Name"
                                        placeholder="e.g. John Doe"
                                        fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                        value={field.value}
                                        onChangeText={field.onChange}
                                        onBlur={field.onBlur}
                                        error={errors?.fullName?.message}
                                    />
                                )}
                            />

                            <Controller
                                name="email"
                                control={control}
                                render={({ field }) => (
                                    <CustomInputComponent
                                        id="addCardholder-input-email"
                                        label="Email"
                                        placeholder="e.g. john@example.com"
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                        value={field.value}
                                        onChangeText={field.onChange}
                                        onBlur={field.onBlur}
                                        error={errors?.email?.message}
                                    />
                                )}
                            />

                            <Controller
                                name="mobileCountryCode"
                                control={control}
                                render={({ field }) => (
                                    <CustomSelectComponent
                                        id="addCardholder-select-dialCode"
                                        fieldLabel="Dial Code"
                                        placeholder="Select Dial Code"
                                        labels={mobileDialCodes}
                                        fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                        value={field.value || null}
                                        onChange={field.onChange}
                                        error={errors?.mobileCountryCode?.message}
                                    />
                                )}
                            />

                            <Controller
                                name="mobileCountryName"
                                control={control}
                                render={({ field }) => (
                                    <CustomSelectComponent
                                        id="addCardholder-select-countryName"
                                        fieldLabel="Country"
                                        placeholder="Select Country"
                                        labels={mobileCountryCodes}
                                        fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                        value={field.value || null}
                                        onChange={field.onChange}
                                        error={errors?.mobileCountryName?.message}
                                    />
                                )}
                            />

                            <Controller
                                name="phoneNumber"
                                control={control}
                                render={({ field }) => (
                                    <CustomInputComponent
                                        id="addCardholder-input-phoneNumber"
                                        label="Phone Number"
                                        placeholder="e.g. 9876543210"
                                        keyboardType="phone-pad"
                                        fieldLabelClassname="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                        value={field.value}
                                        onChangeText={field.onChange}
                                        onBlur={field.onBlur}
                                        error={errors?.phoneNumber?.message}
                                    />
                                )}
                            />

                            <Controller
                                name="dateOfBirth"
                                control={control}
                                render={({ field }) => (
                                    <CustomDatePickerComponent
                                        id="addCardholder-input-dateOfBirth"
                                        fieldLabel="Date of Birth"
                                        label="Select date of birth"
                                        date={field.value}
                                        setDate={field.onChange}
                                        restrictTo18Years
                                        fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                        hint="* Must be at least 18 years old"
                                        error={errors?.dateOfBirth?.message}
                                    />
                                )}
                            />

                            <Controller
                                name="gender"
                                control={control}
                                render={({ field }) => (
                                    <CustomSelectComponent
                                        id="addCardholder-select-gender"
                                        fieldLabel="Gender"
                                        placeholder="Select Gender"
                                        labels={['MALE', 'FEMALE']}
                                        fieldLabelClassName="text-xs font-semibold uppercase text-[var(--color-ink-soft)]"
                                        value={field.value}
                                        onChange={field.onChange}
                                        error={errors?.gender?.message}
                                    />
                                )}
                            />

                            {/* Actions */}
                            <View className="mt-2 flex-row items-center gap-3 pt-4 border-t border-[var(--color-line)]">
                                <View className="flex-1">
                                    <CustomButtonComponent
                                        id="addCardholder-cancel-btn"
                                        label="Cancel"
                                        variant="outline"
                                        onPress={handleClose}
                                        disabled={addCardholderIsLoading}
                                    />
                                </View>
                                <View className="flex-1">
                                    <CustomButtonComponent
                                        id="addCardholder-submit-btn"
                                        variant="navy"
                                        onPress={() => void handleSubmit(handleFormSubmit)()}
                                        showButtonLoader={addCardholderIsLoading}
                                    >
                                        <View className="flex-row items-center gap-1.5">
                                            <UserPlus size={15} color="#ffffff" />
                                            <Text className="text-sm font-semibold text-white">
                                                Add Cardholder
                                            </Text>
                                        </View>
                                    </CustomButtonComponent>
                                </View>
                            </View>
                        </View>
                    </KeyboardAwareScrollView>
                </View>
            </View>
        </Modal>
    );
}
