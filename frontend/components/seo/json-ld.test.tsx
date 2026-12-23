import { render } from "@testing-library/react";

import { JsonLd } from "./json-ld";

describe("JsonLd", () => {
  it("writes the data as JSON in a script tag and cannot be closed by the text inside", () => {
    const { container } = render(<JsonLd data={{ "@type": "Thing", name: "</script><b>x</b>" }} />);

    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script?.innerHTML).not.toContain("</script>");
    expect(JSON.parse(script?.textContent ?? "")).toEqual({
      "@type": "Thing",
      name: "</script><b>x</b>",
    });
  });
});
