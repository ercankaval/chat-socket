package io.masthub.chatsocket.push;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
@EnableAsync
public class PushConfig {

    @Bean
    public RestClient restClient() {
        // Reasonable timeouts so a slow Expo response never blocks an @Async
        // worker for long. Defaults would be "wait forever".
        return RestClient.builder()
                .requestFactory(new org.springframework.http.client.SimpleClientHttpRequestFactory() {{
                    setConnectTimeout((int) Duration.ofSeconds(5).toMillis());
                    setReadTimeout((int) Duration.ofSeconds(15).toMillis());
                }})
                .build();
    }
}
