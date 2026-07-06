"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { eventFormSchema, type EventFormValues } from "@/lib/validators/event-form";
import { slugify } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/admin/form-field";
import { createEvent, updateEvent } from "@/lib/actions/events.actions";
import type { Event } from "@/types/database";

export function EventForm({
  event,
  submitLabel,
}: {
  event?: Event;
  submitLabel: string;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(Boolean(event));

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: event?.title ?? "",
      slug: event?.slug ?? "",
      description: event?.description ?? "",
      category: event?.category ?? "",
      department: event?.department ?? "",
      venue: event?.venue ?? "",
      academic_year: event?.academic_year ?? "",
      event_date: event?.event_date ?? "",
      drive_folder_id: event?.drive_folder_id ?? "",
      status: event?.status ?? "draft",
    },
  });

  async function submit(values: EventFormValues) {
    setServerError(null);
    try {
      if (event) {
        await updateEvent(event.id, values);
      } else {
        await createEvent(values);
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

      <FormField label="Title" htmlFor="title" error={errors.title?.message}>
        <Input
          id="title"
          {...register("title")}
          onChange={(e) => {
            register("title").onChange(e);
            if (!slugTouched) setValue("slug", slugify(e.target.value));
          }}
        />
      </FormField>

      <FormField label="Slug" htmlFor="slug" error={errors.slug?.message} hint="Used in public URLs">
        <Input
          id="slug"
          {...register("slug")}
          onChange={(e) => {
            setSlugTouched(true);
            register("slug").onChange(e);
          }}
        />
      </FormField>

      <FormField label="Description" htmlFor="description" error={errors.description?.message}>
        <textarea
          id="description"
          rows={4}
          {...register("description")}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
      </FormField>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Category" htmlFor="category" error={errors.category?.message}>
          <Input id="category" {...register("category")} placeholder="Workshop, Fest, Trip…" />
        </FormField>
        <FormField label="Department" htmlFor="department" error={errors.department?.message}>
          <Input id="department" {...register("department")} />
        </FormField>
        <FormField label="Venue" htmlFor="venue" error={errors.venue?.message}>
          <Input id="venue" {...register("venue")} />
        </FormField>
        <FormField
          label="Academic year"
          htmlFor="academic_year"
          error={errors.academic_year?.message}
          hint="e.g. 2025-26"
        >
          <Input id="academic_year" {...register("academic_year")} placeholder="2025-26" />
        </FormField>
        <FormField label="Event date" htmlFor="event_date" error={errors.event_date?.message}>
          <Input id="event_date" type="date" {...register("event_date")} />
        </FormField>
        <FormField label="Status" htmlFor="status" error={errors.status?.message}>
          <Select id="status" {...register("status")}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </Select>
        </FormField>
      </div>

      <FormField
        label="Google Drive folder ID"
        htmlFor="drive_folder_id"
        error={errors.drive_folder_id?.message}
        hint="From the Drive folder URL — used by the sync service in Phase 4"
      >
        <Input id="drive_folder_id" {...register("drive_folder_id")} />
      </FormField>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
