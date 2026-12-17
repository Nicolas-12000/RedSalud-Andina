package co.redsalud.andina.episodio;

import java.time.Instant;
import java.util.UUID;

import co.redsalud.andina.episodio.internal.Episode;

/** Minimal clinical metadata used in authenticated selectors; it does not expose fields or attachments. */
public record EpisodeSummary(UUID id, UUID patientId, String centerId, EpisodeStatus status, Instant openedAt) {

	static EpisodeSummary of(Episode episode) {
		return new EpisodeSummary(episode.getId(), episode.getPatientId(), episode.getCenterId(),
				episode.getStatus(), episode.getOpenedAt());
	}
}
