package co.redsalud.andina;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModule;
import org.springframework.modulith.core.ApplicationModules;

class ModularityTests {

	static final ApplicationModules MODULES = ApplicationModules.of(RedsaludAndinaApplication.class);

	@Test
	void verifiesModuleBoundaries() {
		MODULES.verify();
	}

	/** Each module now ships in its own Maven jar: make sure Modulith still finds all of them on the classpath. */
	@Test
	void detectsEveryMavenModuleAsAnApplicationModule() {
		assertThat(MODULES.stream().map(ApplicationModule::getIdentifier).map(Object::toString))
				.containsExactlyInAnyOrder("agenda", "analitica", "api", "auditoria", "episodio", "identidad", "interconsulta",
						"legado", "receta");
	}
}
