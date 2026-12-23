import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { buildManagedUser } from "../test-support/build-managed-user";
import { UserListItem } from "./user-list-item";

function renderItem(overrides: Parameters<typeof buildManagedUser>[0] = {}, isCurrentUser = false) {
  const handlers = { onEdit: jest.fn(), onResetPassword: jest.fn(), onDelete: jest.fn() };
  const user = buildManagedUser(overrides);
  render(
    <ul>
      <UserListItem user={user} isCurrentUser={isCurrentUser} {...handlers} />
    </ul>,
  );
  return { user, ...handlers };
}

describe("UserListItem", () => {
  it("shows the details of a member", () => {
    renderItem();

    expect(screen.getByText("Rina Putri")).toBeInTheDocument();
    expect(screen.getByText("rina@example.test")).toBeInTheDocument();
    expect(screen.getByText("+628123456789")).toBeInTheDocument();
    expect(screen.getByText("Member")).toBeInTheDocument();
    expect(screen.queryByText("You")).not.toBeInTheDocument();
  });

  it("marks admins, the signed-in person and a pending password change", () => {
    renderItem({ role: "admin", phoneNumber: null, mustChangePassword: true }, true);

    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("You")).toBeInTheDocument();
    expect(screen.getByText("Must change password")).toBeInTheDocument();
    expect(screen.getByText("No phone number")).toBeInTheDocument();
  });

  it("passes the person to each action", async () => {
    const { user, onEdit, onResetPassword, onDelete } = renderItem();

    await userEvent.click(screen.getByRole("button", { name: "Edit Rina Putri" }));
    await userEvent.click(screen.getByRole("button", { name: "Reset password of Rina Putri" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove Rina Putri" }));

    expect(onEdit).toHaveBeenCalledWith(user);
    expect(onResetPassword).toHaveBeenCalledWith(user);
    expect(onDelete).toHaveBeenCalledWith(user);
  });

  it("does not let you remove yourself", () => {
    renderItem({}, true);

    expect(screen.getByRole("button", { name: "Remove Rina Putri" })).toBeDisabled();
  });
});
