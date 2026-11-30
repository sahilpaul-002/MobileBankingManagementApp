import { z } from 'zod';

export const CARD_LIMIT_MIN = 10;

export const CARD_LIMIT_MAX = {
    daily: 10000,
    monthly: 50000,
    yearly: 100000,
} as const;

export function validateCardLimit(
    value: string,
    limitType: keyof typeof CARD_LIMIT_MAX
): boolean {
    const trimmedValue = value.trim();
    if (!trimmedValue) return false;
    if (!/^\d+(\.\d{1,4})?$/.test(trimmedValue)) return false;

    const numericValue = Number(trimmedValue);
    if (!Number.isFinite(numericValue)) return false;
    if (numericValue < CARD_LIMIT_MIN) return false;
    if (numericValue > CARD_LIMIT_MAX[limitType]) return false;

    return true;
}

export function validateLimitsHierarchy(
    ctx: z.RefinementCtx,
    limits: { dailyLimit: string; monthlyLimit: string; yearlyLimit: string },
    pathPrefix: string[] = []
) {
    const { dailyLimit, monthlyLimit, yearlyLimit } = limits;

    if (dailyLimit && !validateCardLimit(dailyLimit, 'daily')) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Daily limit must be between 10 and 10,000 with a maximum of 4 decimal places',
            path: [...pathPrefix, 'dailyLimit'],
        });
    }

    if (monthlyLimit && !validateCardLimit(monthlyLimit, 'monthly')) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Monthly limit must be between 10 and 50,000 with a maximum of 4 decimal places',
            path: [...pathPrefix, 'monthlyLimit'],
        });
    }

    if (yearlyLimit && !validateCardLimit(yearlyLimit, 'yearly')) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Yearly limit must be between 10 and 100,000 with a maximum of 4 decimal places',
            path: [...pathPrefix, 'yearlyLimit'],
        });
    }

    if (
        dailyLimit &&
        monthlyLimit &&
        validateCardLimit(dailyLimit, 'daily') &&
        validateCardLimit(monthlyLimit, 'monthly') &&
        Number(dailyLimit) >= Number(monthlyLimit)
    ) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Daily limit must be less than monthly limit',
            path: [...pathPrefix, 'dailyLimit'],
        });
    }

    if (
        monthlyLimit &&
        yearlyLimit &&
        validateCardLimit(monthlyLimit, 'monthly') &&
        validateCardLimit(yearlyLimit, 'yearly') &&
        Number(monthlyLimit) >= Number(yearlyLimit)
    ) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Monthly limit must be less than yearly limit',
            path: [...pathPrefix, 'monthlyLimit'],
        });
    }
}

export const createCardFormSchema = z
    .object({
        nameOnCard: z
            .string({ error: 'Name on card is required and must be a string' })
            .trim()
            .min(3, 'Name on card must be at least 3 characters')
            .max(50, 'Name on card cannot exceed 50 characters')
            .regex(
                /^[A-Za-z0-9\s.'-]+$/,
                "Name on card can only contain letters, numbers, spaces, dots (.), apostrophes ('), and hyphens (-)"
            ),
        cardType: z.enum(['VIRTUAL', 'PHYSICAL'], {
            error: 'Please select a valid card type',
        }),
        cardCurrency: z.literal('USD', {
            error: 'Card currency must be USD',
        }),
        cardLimits: z.object({
            dailyLimit: z.string().trim().optional().default(''),
            monthlyLimit: z.string().trim().optional().default(''),
            yearlyLimit: z.string().trim().optional().default(''),
        }),
        merchantCategories: z.array(z.string()).optional().default([]),
    })
    .superRefine((data, ctx) => {
        const { dailyLimit, monthlyLimit, yearlyLimit } = data.cardLimits;
        const hasAnyLimit = Boolean(dailyLimit || monthlyLimit || yearlyLimit);
        if (!hasAnyLimit) return;

        if (!dailyLimit) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Daily limit is required when limits are configured',
                path: ['cardLimits', 'dailyLimit'],
            });
        }
        if (!monthlyLimit) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Monthly limit is required when limits are configured',
                path: ['cardLimits', 'monthlyLimit'],
            });
        }
        if (!yearlyLimit) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Yearly limit is required when limits are configured',
                path: ['cardLimits', 'yearlyLimit'],
            });
        }

        validateLimitsHierarchy(ctx, { dailyLimit, monthlyLimit, yearlyLimit }, ['cardLimits']);
    });

export type CreateCardFormInput = z.input<typeof createCardFormSchema>;
export type CreateCardFormOutput = z.output<typeof createCardFormSchema>;
