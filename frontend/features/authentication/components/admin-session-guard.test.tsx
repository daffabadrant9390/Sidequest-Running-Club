import { render, screen } from "@testing-library/react";

import { useCurrentUser } from "../hooks/use-current-user";
import { AdminSessionGuard } from "./admin-session-guard";

const replaceMock = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: replaceMock }) }));
jest.mock("../hooks/use-current-user");

const useCurrentUserMock = jest.mocked(useCurrentUser);

const admin = {
  id: "0b1f2e5c-6a38-4f6e-9a0b-5d1d0e7f9c11",
  email: "admin@example.test",
  displayName: "Admin",
  phoneNumber: null,
  role: "admin" as const,
  mustChangePassword: false,
};

function mockQuery(result: { data?: unknown; isPending?: boolean; isError?: boolean }) {
  useCurrentUserMock.mockReturnValue({
    data: result.data,
    isPending: result.isPending ?? false,
    isError: result.isError ?? false,
  } as ReturnType<typeof useCurrentUser>);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("AdminSessionGuard", () => {
  it("shows a loading text first", () => {
    mockQuery({ isPending: true });
    render(<AdminSessionGuard>secret</AdminSessionGuard>);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("shows an error when the account cannot be loaded", () => {
    mockQuery({ isError: true });
    render(<AdminSessionGuard>secret</AdminSessionGuard>);
    expect(screen.getByText(/could not load your account/)).toBeInTheDocument();
  });

  it("sends visitors who are not signed in to the log-in page", () => {
    mockQuery({ data: null });
    render(<AdminSessionGuard>secret</AdminSessionGuard>);
    expect(replaceMock).toHaveBeenCalledWith("/admin/log-in");
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
  });

  it("sends a temporary password to the change-password page", () => {
    mockQuery({ data: { ...admin, mustChangePassword: true } });
    render(<AdminSessionGuard>secret</AdminSessionGuard>);
    expect(replaceMock).toHaveBeenCalledWith("/admin/change-password");
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
  });

  it("keeps members out", () => {
    mockQuery({ data: { ...admin, role: "member" } });
    render(<AdminSessionGuard>secret</AdminSessionGuard>);
    expect(screen.getByText(/does not have access/)).toBeInTheDocument();
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
  });

  it("shows the dashboard to admins", () => {
    mockQuery({ data: admin });
    render(<AdminSessionGuard>secret</AdminSessionGuard>);
    expect(screen.getByText("secret")).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });
});
