"use client";

import { Button } from "@/components/shadcnui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcnui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/shadcnui/field";
import { Input } from "@/components/shadcnui/input";
import { Textarea } from "@/components/shadcnui/textarea";
import { updateClientSchema, type UpdateClientInput } from "@/lib/zodSchema";
import { updateClient } from "@/server/client/updateClient";
import { zodResolver } from "@hookform/resolvers/zod";
import { Gender } from "@generated/prisma/enums";
import { format } from "date-fns";
import { CalendarIcon, Loader2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { Calendar } from "../shadcnui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../shadcnui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../shadcnui/select";
import type { ClientListItem } from "@/server/client/getClients";

type EditableClient = ClientListItem[number];

type EditClientDialogProps = {
  client: EditableClient | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (client: EditableClient) => void;
};

const EditClientDialog = ({
  client,
  onOpenChange,
  onSaved,
}: EditClientDialogProps) => {
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const {
    handleSubmit,
    control,
    reset,
    formState: { isSubmitting },
  } = useForm<UpdateClientInput>({
    resolver: zodResolver(updateClientSchema),
    defaultValues: {
      id: client?.id ?? "",
      name: client?.name ?? "",
      address: client?.address ?? "",
      contactInformation: client?.contactInformation ?? "",
      gender: (client?.gender as Gender | null) ?? undefined,
      birthdate: client?.birthdate ?? undefined,
    },
    mode: "all",
  });

  useEffect(() => {
    if (!client) return;

    reset({
      id: client.id,
      name: client.name,
      address: client.address,
      contactInformation: client.contactInformation,
      gender: (client.gender as Gender | null) ?? undefined,
      birthdate: client.birthdate ?? undefined,
    });
  }, [client, reset]);

  const onSubmit = async (values: UpdateClientInput) => {
    try {
      const result = await updateClient(values);

      if (!result.success) {
        toast.error(result.error ?? "Failed to update client");
        return;
      }

      onSaved({
        id: values.id,
        name: values.name,
        address: values.address,
        contactInformation: values.contactInformation,
        gender: values.gender ?? null,
        birthdate: values.birthdate ?? null,
        createdAt: client?.createdAt ?? new Date(),
      });
      toast.success("Client updated successfully");
      onOpenChange(false);
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  return (
    <Dialog
      open={client !== null}
      onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl flex-col gap-0 overflow-hidden p-0 sm:w-full">
        <DialogHeader className="shrink-0 border-b px-5 py-4 text-left sm:px-6">
          <DialogTitle>Edit client</DialogTitle>
          <DialogDescription>
            Update this client&apos;s contact details.
          </DialogDescription>
        </DialogHeader>

        {client && (
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              <FieldGroup>
                <Controller
                  name="name"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="client-name">Client name</FieldLabel>
                      <Input
                        {...field}
                        id="client-name"
                        aria-invalid={fieldState.invalid}
                        autoComplete="organization"
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  name="address"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="client-address">Address</FieldLabel>
                      <Textarea
                        {...field}
                        id="client-address"
                        aria-invalid={fieldState.invalid}
                        rows={3}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  name="contactInformation"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="client-contact">
                        Contact information
                      </FieldLabel>
                      <Input
                        {...field}
                        id="client-contact"
                        aria-invalid={fieldState.invalid}
                        autoComplete="email"
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Controller
                    name="gender"
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="client-gender">Gender</FieldLabel>
                        <Select
                          value={field.value ?? "none"}
                          onValueChange={(value) =>
                            field.onChange(value === "none" ? undefined : value)
                          }>
                          <SelectTrigger
                            id="client-gender"
                            className="w-full"
                            aria-invalid={fieldState.invalid}>
                            <SelectValue placeholder="Choose gender" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Not specified</SelectItem>
                            <SelectItem value={Gender.MALE}>Male</SelectItem>
                            <SelectItem value={Gender.FEMALE}>
                              Female
                            </SelectItem>
                            <SelectItem value={Gender.OTHER}>Other</SelectItem>
                          </SelectContent>
                        </Select>
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />

                  <Controller
                    name="birthdate"
                    control={control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel>Date of birth</FieldLabel>
                        <Popover
                          open={datePickerOpen}
                          onOpenChange={setDatePickerOpen}>
                          <PopoverTrigger
                            render={
                              <Button
                                type="button"
                                variant="outline"
                                className="w-full justify-start font-normal">
                                <CalendarIcon />
                                {field.value ?
                                  format(field.value, "dd MMM yyyy")
                                : "Select date"}
                              </Button>
                            }
                          />
                          <PopoverContent
                            className="w-auto max-w-[calc(100vw-2rem)] overflow-hidden p-0"
                            align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              defaultMonth={field.value}
                              captionLayout="dropdown"
                              onSelect={(date) => {
                                field.onChange(date);
                                setDatePickerOpen(false);
                              }}
                            />
                          </PopoverContent>
                        </Popover>
                        {field.value && (
                          <Button
                            type="button"
                            variant="link"
                            className="h-auto w-fit p-0"
                            onClick={() => field.onChange(undefined)}>
                            Clear date
                          </Button>
                        )}
                        {fieldState.invalid && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                </div>
              </FieldGroup>
            </div>

            <DialogFooter className="shrink-0 gap-2 border-t px-5 py-4 sm:px-6">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}>
                {isSubmitting ?
                  <>
                    <Loader2Icon className="animate-spin" /> Saving...
                  </>
                : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EditClientDialog;
