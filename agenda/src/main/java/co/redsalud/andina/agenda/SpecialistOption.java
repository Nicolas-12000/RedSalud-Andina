package co.redsalud.andina.agenda;

import java.time.Instant;
import java.util.UUID;

/** Specialist availability exposed to selectors without leaking unrelated identity data. */
public record SpecialistOption(UUID specialistId, String specialty, Instant nextAvailableAt) {
}
