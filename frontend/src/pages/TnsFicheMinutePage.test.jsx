import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TnsFicheMinutePage } from "./TnsFicheMinutePage";

const storage = vi.hoisted(() => ({ readStorageJson: vi.fn(), writeStorageJson: vi.fn(), removeStorageItem: vi.fn() }));
vi.mock("../lib/storage", () => storage);

beforeEach(() => {
  storage.readStorageJson.mockReturnValue({});
  storage.writeStorageJson.mockReturnValue(true);
  storage.removeStorageItem.mockReturnValue(true);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function mount() {
  render(<MemoryRouter><TnsFicheMinutePage /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText(/Mes notes brutes/), { target: { value: "Note fictive" } });
}

describe("fiche minute de démonstration", () => {
  it("ne confirme pas une sauvegarde refusée et conserve la saisie", () => {
    mount();
    storage.writeStorageJson.mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer localement" }));
    expect(screen.getByRole("status").textContent).toMatch(/Enregistrement impossible/);
    expect(screen.getByLabelText(/Mes notes brutes/).value).toBe("Note fictive");
  });

  it("conserve la saisie si la suppression échoue, puis la vide après succès", () => {
    mount();
    storage.removeStorageItem.mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Remettre à zéro" }));
    expect(screen.getByRole("status").textContent).toMatch(/Suppression impossible/);
    expect(screen.getByLabelText(/Mes notes brutes/).value).toBe("Note fictive");
    storage.removeStorageItem.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Remettre à zéro" }));
    expect(screen.getByLabelText(/Mes notes brutes/).value).toBe("");
  });

  it("ne confirme pas une copie refusée", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("Refus")) } });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Copier Insertis" }));
    expect((await screen.findByRole("status")).textContent).toMatch(/Copie impossible/);
  });
});
