import { render, screen } from "@testing-library/react";

import { AuthCard } from "./auth-card";

describe("AuthCard", () => {
  it("shows the title, the description and the content", () => {
    render(
      <AuthCard title="Dashboard" description="Sign in to continue.">
        <button type="button">Inside</button>
      </AuthCard>,
    );

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByText("Sign in to continue.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Inside" })).toBeInTheDocument();
  });

  it("lets the person switch the theme before signing in", () => {
    render(
      <AuthCard title="Dashboard" description="Sign in to continue.">
        <p>Inside</p>
      </AuthCard>,
    );

    expect(screen.getByRole("button", { name: /^Theme:/ })).toBeInTheDocument();
  });
});
