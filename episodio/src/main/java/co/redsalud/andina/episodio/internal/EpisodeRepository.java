package co.redsalud.andina.episodio.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EpisodeRepository extends JpaRepository<Episode, UUID> {

	List<Episode> findByPatientIdInOrderByOpenedAtDesc(List<UUID> patientIds, Pageable pageable);
}
