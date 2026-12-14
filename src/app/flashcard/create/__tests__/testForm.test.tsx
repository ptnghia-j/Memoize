// Tests for the create-collection form
import React from "react";
import { render, fireEvent, screen, act } from "@testing-library/react";
import CreateCard from "../page";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

const mockPost = jest.fn();
jest.mock("axios", () => ({
  __esModule: true,
  default: { post: (...args: unknown[]) => mockPost(...args) },
}));

jest.mock("react-hot-toast", () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));

describe("Testing form is handled correctly", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPost.mockResolvedValue({ data: { id: "c1" } });
  });

  it("does not submit if the form is invalid", () => {
    render(<CreateCard />);

    // Empty title leaves the submit button disabled, so nothing is posted.
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("submits if the form is valid", async () => {
    render(<CreateCard />);

    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("My first collection"), {
        target: { value: "My first collection" },
      });
    });

    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    });

    expect(mockPost).toHaveBeenCalledWith("/api/collections", {
      title: "My first collection",
    });
    expect(mockPush).toHaveBeenCalledWith("/flashcard/collections/c1");
  });
});
