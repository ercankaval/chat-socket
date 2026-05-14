package io.masthub.chatsocket.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * OpenAPI / Swagger UI setup.
 *
 * Defines a single "bearer-jwt" security scheme so Swagger UI's "Authorize"
 * button accepts the JWT issued by /api/auth/login. Every operation under
 * /api/** is treated as requiring it (auth endpoints still work — security
 * requirement is a hint to the UI, not an enforcement).
 *
 * UI:    /swagger-ui.html
 * Spec:  /v3/api-docs
 */
@Configuration
public class OpenApiConfig {

    private static final String BEARER_SCHEME = "bearer-jwt";

    @Bean
    public OpenAPI chatSocketOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Chat Socket API")
                        .version("v1")
                        .description("REST API for the chat-socket app."))
                .components(new Components().addSecuritySchemes(
                        BEARER_SCHEME,
                        new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME));
    }
}
