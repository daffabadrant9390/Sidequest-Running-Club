import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { ManagedUser } from "../api/user-management-schemas";

interface UserListItemProps {
  user: ManagedUser;
  isCurrentUser: boolean;
  onEdit: (user: ManagedUser) => void;
  onResetPassword: (user: ManagedUser) => void;
  onDelete: (user: ManagedUser) => void;
}

/** One person with the actions an admin can take. You cannot remove yourself. */
export function UserListItem({
  user,
  isCurrentUser,
  onEdit,
  onResetPassword,
  onDelete,
}: UserListItemProps) {
  return (
    <li className="flex flex-col gap-3 rounded-(--radius-card) border border-border bg-card p-4 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold break-words">{user.displayName}</p>
          {isCurrentUser ? <Badge>You</Badge> : null}
          <Badge tone={user.role === "admin" ? "accent" : "neutral"}>
            {user.role === "admin" ? "Admin" : "Member"}
          </Badge>
          {user.mustChangePassword ? <Badge tone="warning">Must change password</Badge> : null}
        </div>
        <p className="text-sm break-all text-muted-foreground">{user.email}</p>
        <p className="text-sm text-muted-foreground">{user.phoneNumber ?? "No phone number"}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="small"
          aria-label={`Edit ${user.displayName}`}
          onClick={() => onEdit(user)}
        >
          Edit
        </Button>
        <Button
          variant="secondary"
          size="small"
          aria-label={`Reset password of ${user.displayName}`}
          onClick={() => onResetPassword(user)}
        >
          Reset password
        </Button>
        <Button
          variant="danger"
          size="small"
          aria-label={`Remove ${user.displayName}`}
          disabled={isCurrentUser}
          title={isCurrentUser ? "You cannot remove yourself." : undefined}
          onClick={() => onDelete(user)}
        >
          Remove
        </Button>
      </div>
    </li>
  );
}
