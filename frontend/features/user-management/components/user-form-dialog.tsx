"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { PhoneNumberInput } from "@/components/phone-number-input";
import { ApiError } from "@/lib/api/api-error";

import { createUser, updateUser } from "../api/user-management-api";
import {
  createUserFormSchema,
  editUserFormSchema,
  type UserFormValues,
} from "../api/user-form-schemas";
import type { ManagedUser } from "../api/user-management-schemas";
import { USERS_QUERY_KEY } from "../hooks/use-user-list";
import { useUserDialogStore } from "../store/user-dialog-store";
import { TemporaryPasswordField } from "./temporary-password-field";

const ROLE_OPTIONS = [
  { value: "member", label: "Member" },
  { value: "admin", label: "Admin" },
] as const;

type UserFormDialogProps =
  { mode: "create" } | { mode: "edit"; userToEdit: ManagedUser; isEditingOwnAccount: boolean };

/** One dialog for adding a person and for editing one. Checks every field before it sends. */
export function UserFormDialog(props: UserFormDialogProps) {
  const queryClient = useQueryClient();
  const closeDialog = useUserDialogStore((state) => state.closeDialog);
  const isCreating = props.mode === "create";
  const userToEdit = props.mode === "edit" ? props.userToEdit : null;
  const isEditingOwnAccount = props.mode === "edit" && props.isEditingOwnAccount;

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(isCreating ? createUserFormSchema : editUserFormSchema),
    defaultValues: {
      displayName: userToEdit?.displayName ?? "",
      email: userToEdit?.email ?? "",
      phoneNumber: userToEdit?.phoneNumber ?? undefined,
      role: userToEdit?.role ?? "member",
      temporaryPassword: "",
    },
  });
  const temporaryPassword = useWatch({ control, name: "temporaryPassword" });

  const submitForm = handleSubmit(async (values) => {
    try {
      if (userToEdit) {
        await updateUser(userToEdit.id, {
          displayName: values.displayName,
          email: values.email,
          phoneNumber: values.phoneNumber ?? null,
          // The server refuses to let admins change their own role, so it is not sent.
          ...(isEditingOwnAccount ? {} : { role: values.role }),
        });
        toast.success(`Saved the changes to ${values.displayName}.`);
      } else {
        await createUser(values);
        toast.success(
          `${values.displayName} was added. Share the temporary password with them by hand.`,
        );
      }
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      closeDialog();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
      if (error instanceof ApiError && error.errorCode === "EMAIL_ALREADY_USED") {
        setError("email", { message: "Someone else already uses this email address." });
      }
      toast.error(message);
    }
  });

  return (
    <Dialog
      title={isCreating ? "Add a person" : "Edit person"}
      description={
        isCreating
          ? "They sign in with this email and the temporary password."
          : "Change the details of this person."
      }
      onClose={closeDialog}
    >
      <form onSubmit={submitForm} noValidate className="flex flex-col gap-4">
        <TextField
          label="Name"
          autoComplete="off"
          errorMessage={errors.displayName?.message}
          {...register("displayName")}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="off"
          errorMessage={errors.email?.message}
          {...register("email")}
        />
        <Controller
          control={control}
          name="phoneNumber"
          render={({ field }) => (
            <PhoneNumberInput
              label="Phone number (optional)"
              value={field.value}
              onChange={field.onChange}
              errorMessage={errors.phoneNumber?.message}
              hint="Choose the country, then type the number."
            />
          )}
        />
        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <SelectField
              label="Role"
              options={ROLE_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              disabled={isEditingOwnAccount}
              hint={
                isEditingOwnAccount
                  ? "You cannot change your own role."
                  : "Admins can manage everything, including other people."
              }
              errorMessage={errors.role?.message}
            />
          )}
        />
        {isCreating ? (
          <TemporaryPasswordField
            currentValue={temporaryPassword}
            onGenerate={(generatedPassword) =>
              setValue("temporaryPassword", generatedPassword, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
            errorMessage={errors.temporaryPassword?.message}
            {...register("temporaryPassword")}
          />
        ) : null}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={closeDialog} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : isCreating ? "Add person" : "Save changes"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
