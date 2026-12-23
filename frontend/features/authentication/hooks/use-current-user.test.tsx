import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

import { getCurrentUser } from "../api/authentication-api";
import { useCurrentUser } from "./use-current-user";

jest.mock("../api/authentication-api");

describe("useCurrentUser", () => {
  it("loads the signed-in person", async () => {
    jest.mocked(getCurrentUser).mockResolvedValue(null);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useCurrentUser(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });
});
