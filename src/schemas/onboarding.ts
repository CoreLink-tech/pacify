import { z } from "zod";

export const onboardingSchema = z.object({
  facultyId: z.string().min(1, "Please select your faculty"),
  departmentId: z.string().min(1, "Please select your department"),
  levelId: z.string().min(1, "Please select your level"),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
