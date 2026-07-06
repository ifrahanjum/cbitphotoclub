"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { memberFormSchema, type MemberFormValues } from "@/lib/validators/member-form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/admin/form-field";
import { createMember, updateMember } from "@/lib/actions/members.actions";
import type { Member } from "@/types/database";

export function MemberForm({
  member,
  submitLabel,
}: {
  member?: Member;
  submitLabel: string;
}) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: {
      name: member?.name ?? "",
      email: member?.email ?? "",
      phone: member?.phone ?? "",
      department: member?.department ?? "",
      year: member?.year ?? "",
      joined_club: member?.joined_club ?? "",
      status: member?.status ?? "active",
      position: member?.position ?? "member",
      is_core_committee: member?.is_core_committee ?? false,
      skills: member?.skills?.join(", ") ?? "",
      profile_photo_url: member?.profile_photo_url ?? "",
    },
  });

  async function submit(values: MemberFormValues) {
    setServerError(null);
    try {
      if (member) {
        await updateMember(member.id, values);
      } else {
        await createMember(values);
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="max-w-2xl space-y-5">
      {serverError && (
        <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-500">{serverError}</p>
      )}

      <FormField label="Name" htmlFor="name" error={errors.name?.message}>
        <Input id="name" {...register("name")} />
      </FormField>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" {...register("email")} />
        </FormField>
        <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" {...register("phone")} />
        </FormField>
        <FormField label="Department" htmlFor="department" error={errors.department?.message}>
          <Input id="department" {...register("department")} />
        </FormField>
        <FormField label="Year" htmlFor="year" error={errors.year?.message}>
          <Input id="year" {...register("year")} placeholder="2nd year" />
        </FormField>
        <FormField label="Joined club" htmlFor="joined_club" error={errors.joined_club?.message}>
          <Input id="joined_club" type="date" {...register("joined_club")} />
        </FormField>
        <FormField label="Status" htmlFor="status" error={errors.status?.message}>
          <Select id="status" {...register("status")}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="alumni">Alumni</option>
          </Select>
        </FormField>
        <FormField label="Position" htmlFor="position" error={errors.position?.message}>
          <Select id="position" {...register("position")}>
            <option value="member">Member</option>
            <option value="junior_coordinator">Junior Coordinator</option>
            <option value="senior_coordinator">Senior Coordinator</option>
          </Select>
        </FormField>
        <FormField
          label="Profile photo URL"
          htmlFor="profile_photo_url"
          error={errors.profile_photo_url?.message}
        >
          <Input id="profile_photo_url" {...register("profile_photo_url")} />
        </FormField>
      </div>

      <FormField
        label="Skills"
        htmlFor="skills"
        error={errors.skills?.message}
        hint="Comma-separated, e.g. Lightroom, Portrait, Drone"
      >
        <Input id="skills" {...register("skills")} />
      </FormField>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...register("is_core_committee")} className="h-4 w-4 rounded border-input" />
        Core Committee member (can access the admin dashboard once linked to a login)
      </label>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
