package co.redsalud.andina.identidad.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CareRelationshipRepository extends JpaRepository<CareRelationship, UUID> {

	boolean existsByProfessionalSubjectAndPatientId(UUID professionalSubject, UUID patientId);

	List<CareRelationship> findByProfessionalSubject(UUID professionalSubject);
}
