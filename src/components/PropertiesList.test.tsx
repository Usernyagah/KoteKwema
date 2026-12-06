import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PropertiesList from "./PropertiesList";

const mockProperties = [
  {
    id: "1",
    title: "Test Property",
    category: "residential",
    location: "Nairobi",
    price: 500000,
    images: ["https://res.cloudinary.com/demo/image/upload/v1234/sample.jpg"],
    description: "Test description",
    createdAt: { toMillis: () => Date.now() },
  },
];

let mockGetDocsResult: any;

const mockGetDocs = vi.fn(() => mockGetDocsResult);

vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  getDocs: () => mockGetDocs(),
}));

vi.mock("@/lib/firebase", () => ({
  db: {},
}));

describe("PropertiesList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetDocsResult = {
      forEach: (callback: (doc: any) => void) => {
        mockProperties.forEach((prop) => {
          callback({
            id: prop.id,
            data: () => prop,
          });
        });
      },
    };
  });

  it("should show loading state initially", () => {
    render(
      <MemoryRouter>
        <PropertiesList />
      </MemoryRouter>
    );
    expect(screen.getByText(/loading projects/i)).toBeInTheDocument();
  });

  it("should display properties as crawlable links with optimized images when loaded", async () => {
    render(
      <MemoryRouter>
        <PropertiesList category="residential" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText(/loading projects/i)).not.toBeInTheDocument();
    });

    const link = screen.getByRole("link", { name: /test property/i });
    expect(link).toHaveAttribute("href", "/projects/project/1");

    const img = screen.getByAltText("Test Property");
    expect(img).toHaveAttribute(
      "src",
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_900,c_limit/v1234/sample.jpg"
    );
    expect(img).toHaveAttribute("loading", "lazy");
  });

  it("should show message when no projects found", async () => {
    mockGetDocsResult = {
      forEach: () => {},
    };

    render(
      <MemoryRouter>
        <PropertiesList />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/no projects found/i)).toBeInTheDocument();
    });
  });
});
