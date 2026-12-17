import { describe, expect, it } from "vitest";

import { patientOptions, shortId, slotsForSpecialist } from "@/lib/selections";
import type { EpisodeSummary, Slot } from "@/lib/types";

describe("selection helpers", () => {
  it("deduplicates patients using their latest episode", () => {
    const episodes: EpisodeSummary[] = [
      { id: "e1", patientId: "patient-a", centerId: "c", status: "OPEN", openedAt: "2026-12-16T14:00:00Z" },
      { id: "e2", patientId: "patient-a", centerId: "c", status: "CLOSED", openedAt: "2026-12-15T14:00:00Z" },
      { id: "e3", patientId: "patient-b", centerId: "c", status: "OPEN", openedAt: "2026-12-14T14:00:00Z" },
    ];

    expect(patientOptions(episodes).map(({ id }) => id)).toEqual(["patient-a", "patient-b"]);
  });

  it("filters available slots by the selected specialist", () => {
    const slots = [
      { id: "one", specialistId: "doctor-a" },
      { id: "two", specialistId: "doctor-b" },
    ] as Slot[];

    expect(slotsForSpecialist(slots, "doctor-b").map(({ id }) => id)).toEqual(["two"]);
    expect(slotsForSpecialist(slots, "")).toHaveLength(2);
  });

  it("shortens internal identifiers for display", () => {
    expect(shortId("12345678-1234-1234")).toBe("12345678…");
  });
});
