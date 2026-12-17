package co.redsalud.andina.episodio.internal;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import co.redsalud.andina.episodio.AdjuntoStorage;
import jakarta.annotation.PreDestroy;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.ServerSideEncryption;

@Component
@Profile("aws")
class S3AdjuntoStorage implements AdjuntoStorage {

	private final S3Client s3;
	private final String bucket;
	private final String kmsKeyArn;

	S3AdjuntoStorage(@Value("${redsalud.aws.region}") String region,
			@Value("${redsalud.attachments.s3.bucket}") String bucket,
			@Value("${redsalud.attachments.s3.kms-key-arn}") String kmsKeyArn) {
		this.s3 = S3Client.builder().region(Region.of(region)).build();
		this.bucket = bucket;
		this.kmsKeyArn = kmsKeyArn;
	}

	@Override
	public void store(String key, String contentType, byte[] content) {
		var request = PutObjectRequest.builder().bucket(bucket).key(key).contentType(contentType)
				.serverSideEncryption(ServerSideEncryption.AWS_KMS).ssekmsKeyId(kmsKeyArn).build();
		s3.putObject(request, RequestBody.fromBytes(content));
	}

	@Override
	public byte[] load(String key) {
		return s3.getObjectAsBytes(GetObjectRequest.builder().bucket(bucket).key(key).build()).asByteArray();
	}

	@PreDestroy
	void close() {
		s3.close();
	}
}
