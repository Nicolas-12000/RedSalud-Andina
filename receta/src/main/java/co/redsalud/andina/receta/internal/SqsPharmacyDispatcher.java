package co.redsalud.andina.receta.internal;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import co.redsalud.andina.receta.PharmacyDispatcher;
import co.redsalud.andina.receta.PrescriptionSigned;
import jakarta.annotation.PreDestroy;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.sqs.SqsClient;
import software.amazon.awssdk.services.sqs.model.SendMessageRequest;

@Component
@Profile("aws")
class SqsPharmacyDispatcher implements PharmacyDispatcher {

	private final SqsClient sqs;
	private final String queueUrl;

	SqsPharmacyDispatcher(@Value("${redsalud.aws.region}") String region,
			@Value("${redsalud.pharmacy.sqs.queue-url}") String queueUrl) {
		this.sqs = SqsClient.builder().region(Region.of(region)).build();
		this.queueUrl = queueUrl;
	}

	@Override
	public void send(PrescriptionSigned message) {
		sqs.sendMessage(SendMessageRequest.builder().queueUrl(queueUrl).messageGroupId("pharmacy")
				.messageDeduplicationId(message.prescriptionId().toString()).messageBody(body(message)).build());
	}

	private static String body(PrescriptionSigned message) {
		String content = Base64.getEncoder().encodeToString(message.content().getBytes(StandardCharsets.UTF_8));
		return "{\"prescriptionId\":\"" + message.prescriptionId() + "\",\"episodeId\":\"" + message.episodeId()
				+ "\",\"patientId\":\"" + message.patientId() + "\",\"contentBase64\":\"" + content
				+ "\",\"contentHash\":\"" + message.contentHash() + "\",\"signedAt\":\"" + message.signedAt() + "\"}";
	}

	@PreDestroy
	void close() {
		sqs.close();
	}
}
