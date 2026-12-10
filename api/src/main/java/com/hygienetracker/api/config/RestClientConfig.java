package com.hygienetracker.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

/** Provides the HTTP client builder the sign-in controllers use to call GitHub and Google. */
@Configuration
public class RestClientConfig {

    /** A plain {@link RestClient.Builder}; each controller sets its own base URL and headers. */
    @Bean
    public RestClient.Builder restClientBuilder() {
        return RestClient.builder();
    }
}
