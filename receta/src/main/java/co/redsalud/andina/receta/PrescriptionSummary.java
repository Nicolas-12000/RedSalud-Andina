package co.redsalud.andina.receta;

import java.time.Instant;
import java.util.UUID;

import co.redsalud.andina.receta.internal.Prescription;

/** Metadata for a prescription selector; the content remains behind the audited read endpoint. */
public record PrescriptionSummary(UUID id, UUID episodeId, UUID patientId, String status, Instant signedAt) {

	static PrescriptionSummary of(Prescription prescription) {
		return new PrescriptionSummary(prescription.getId(), prescription.getEpisodeId(),
				prescription.getPatientId(), prescription.getStatus().name(), prescription.getSignedAt());
	}
}
