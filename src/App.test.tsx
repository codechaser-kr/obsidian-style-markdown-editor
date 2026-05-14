import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

describe("App", () => {
  it("renders the Vite and React heading", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Vite + React" }),
    ).toBeInTheDocument();
  });

  it("increments the counter when the button is clicked", async () => {
    render(<App />);

    const button = screen.getByRole("button", { name: "count is 0" });
    await userEvent.click(button);

    expect(button).toHaveTextContent("count is 1");
  });
});
