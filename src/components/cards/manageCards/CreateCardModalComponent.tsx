import CreateCardFormContent from '@/components/cards/createCard/CreateCardFormContent';
import { useAppSelector } from '@/redux/hooks/reduxHooks';
import { selectCardholderId, selectEmail } from '@/redux/slice/user/userSlice';
import { ArrowLeft, X } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from 'react-native';

interface CreateCardModalComponentProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function CreateCardModalComponent({
    isOpen,
    onClose,
}: CreateCardModalComponentProps) {
    const userEmail = useAppSelector(selectEmail);
    const userCardholderId = useAppSelector(selectCardholderId);
    const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);

    const handleClose = () => {
        setIsCategoryPickerOpen(false);
        onClose();
    };

    return (
        <Modal
            animationType="slide"
            transparent
            visible={isOpen}
            onRequestClose={handleClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                className="flex-1 bg-black/60 justify-end"
            >
                <Pressable
                    className="flex-1"
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close create card modal"
                />

                <View className="w-full h-[90%] rounded-t-3xl border-t border-[var(--color-line)] bg-[var(--color-app-surface)] shadow-2xl overflow-hidden pb-safe-offset-4">
                    {/* Header */}
                    <View className="flex-row items-center justify-between border-b border-[var(--color-line)] bg-[var(--color-app-subtle)] rounded-t-3xl px-6 py-4">
                        <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                            {isCategoryPickerOpen ? (
                                <Pressable
                                    onPress={() => setIsCategoryPickerOpen(false)}
                                    hitSlop={8}
                                    className="h-8 w-8 items-center justify-center rounded-full bg-[var(--color-app-surface)] border border-[var(--color-line)]"
                                >
                                    <ArrowLeft size={16} color="#0c1830" />
                                </Pressable>
                            ) : null}

                            <View className="flex-1">
                                <Text className="text-lg font-bold text-[var(--color-ink)]">
                                    {isCategoryPickerOpen ? 'Merchant Categories' : 'Create Card'}
                                </Text>
                                <Text className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                                    {isCategoryPickerOpen
                                        ? 'Select authorized merchant categories (optional)'
                                        : 'Configure card attributes and issuance options.'}
                                </Text>
                            </View>
                        </View>

                        <Pressable
                            onPress={handleClose}
                            className="h-8 w-8 items-center justify-center rounded-full bg-[var(--color-app-surface)] border border-[var(--color-line)]"
                            accessibilityRole="button"
                            accessibilityLabel="Close modal"
                        >
                            <X size={18} color="#0c1830" />
                        </Pressable>
                    </View>

                    <CreateCardFormContent
                        targetEmail={userEmail}
                        targetCardholderId={userCardholderId}
                        isCategoryPickerOpen={isCategoryPickerOpen}
                        onOpenCategoryPicker={() => setIsCategoryPickerOpen(true)}
                        onCloseCategoryPicker={() => setIsCategoryPickerOpen(false)}
                        onCancel={handleClose}
                        onSuccess={handleClose}
                    />
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
