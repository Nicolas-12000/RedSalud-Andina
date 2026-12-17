package co.redsalud.andina.receta.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PrescriptionRepository extends JpaRepository<Prescription, UUID> {

	List<Prescription> findByPatientIdOrderByCreatedAtDesc(UUID patientId, Pageable pageable);

	List<Prescription> findByPatientIdInOrderByCreatedAtDesc(List<UUID> patientIds, Pageable pageable);

}
