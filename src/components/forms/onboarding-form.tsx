"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { completeOnboarding, type OnboardingState } from "@/app/(student)/onboarding/actions/complete-onboarding";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Faculty = { id: string; name: string; code: string };
type Department = { id: string; name: string; code: string; facultyId: string };
type Level = { id: string; name: string; code: string };

type Props = {
  faculties: Faculty[];
  departments: Department[];
  levels: Level[];
};

const initialState: OnboardingState = {};

export function OnboardingForm({ faculties, departments, levels }: Props) {
  const [state, formAction, isPending] = useActionState(completeOnboarding, initialState);
  const [selectedFacultyId, setSelectedFacultyId] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const [selectedLevelId, setSelectedLevelId] = useState(
    levels.find((l) => l.code === "100")?.id ?? levels[0]?.id ?? ""
  );

  const filteredDepartments = departments.filter(
    (d) => d.facultyId === selectedFacultyId
  );

  // Reset department when faculty changes
  useEffect(() => {
    setSelectedDepartmentId("");
  }, [selectedFacultyId]);

  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle>Complete your academic profile</CardTitle>
        <CardDescription>
          Select your faculty, department and level. This determines which courses and
          materials you can access.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-5">
          {state.error && (
            <div className="rounded-md border border-destructive/30 bg-red-50 px-3 py-2 text-sm text-destructive">
              {state.error}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="facultyId" className="text-sm font-medium">
              Faculty
            </label>
            <select
              id="facultyId"
              name="facultyId"
              required
              value={selectedFacultyId}
              onChange={(e) => setSelectedFacultyId(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Select faculty…</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="departmentId" className="text-sm font-medium">
              Department
            </label>
            <select
              id="departmentId"
              name="departmentId"
              required
              value={selectedDepartmentId}
              onChange={(e) => setSelectedDepartmentId(e.target.value)}
              disabled={!selectedFacultyId}
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <option value="">
                {selectedFacultyId ? "Select department…" : "Select a faculty first"}
              </option>
              {filteredDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="levelId" className="text-sm font-medium">
              Level
            </label>
            <select
              id="levelId"
              name="levelId"
              required
              value={selectedLevelId}
              onChange={(e) => setSelectedLevelId(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              Currently only 100 Level is supported for the initial launch.
            </p>
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Saving…" : "Continue to dashboard"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
