package co.redsalud.andina.analitica;

import java.util.List;
import java.util.Map;
import java.util.SortedSet;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import co.redsalud.andina.analitica.internal.IndicatorsQueries;
import co.redsalud.andina.analitica.internal.IndicatorsQueries.ConsultTotals;
import co.redsalud.andina.analitica.internal.IndicatorsQueries.EpisodeTotals;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class IndicatorsService {

	private final IndicatorsQueries queries;

	/** One row per center that has episodes or interconsultas, sorted by center id. O(n log n) in the number of centers. */
	@PreAuthorize("hasRole('NETWORK_MANAGER')")
	@Transactional(readOnly = true)
	public List<CenterIndicators> byCenter() {
		Map<String, EpisodeTotals> episodes = indexByCenter(queries.episodeTotals(), EpisodeTotals::centerId);
		Map<String, ConsultTotals> consults = indexByCenter(queries.consultTotals(), ConsultTotals::centerId);
		return allCenters(episodes, consults).stream()
				.map(center -> toIndicators(center, episodes.get(center), consults.get(center)))
				.toList();
	}

	private static <T> Map<String, T> indexByCenter(List<T> totals, Function<T, String> centerOf) {
		return totals.stream().collect(Collectors.toMap(centerOf, Function.identity(), (first, second) -> second));
	}

	private static SortedSet<String> allCenters(Map<String, ?> episodes, Map<String, ?> consults) {
		SortedSet<String> centers = new TreeSet<>(episodes.keySet());
		centers.addAll(consults.keySet());
		return centers;
	}

	private static CenterIndicators toIndicators(String center, EpisodeTotals episodes, ConsultTotals consults) {
		long requested = consults == null ? 0 : consults.requested();
		long closed = consults == null ? 0 : consults.closed();
		long teleconsults = episodes == null ? 0 : episodes.teleconsults();
		long uniquePatients = episodes == null ? 0 : episodes.uniquePatients();
		Double averageWait = consults == null ? null : consults.averageWaitSeconds();
		return new CenterIndicators(center, teleconsults, uniquePatients, requested, closed, closedRatio(requested, closed),
				averageWait);
	}

	private static Double closedRatio(long requested, long closed) {
		return requested == 0 ? null : (double) closed / requested;
	}
}
