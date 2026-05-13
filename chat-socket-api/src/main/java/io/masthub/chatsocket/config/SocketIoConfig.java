package io.masthub.chatsocket.config;

import com.corundumstudio.socketio.AuthorizationListener;
import com.corundumstudio.socketio.Configuration;
import com.corundumstudio.socketio.SocketIOServer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;

/**
 * Configures the embedded Netty-based Socket.IO server.
 * <p>
 * Runs on its own port (default 9092), separate from the HTTP server (8080).
 * The lifecycle (start/stop) is owned by {@link io.masthub.chatsocket.chat.socket.SocketIoServerRunner}.
 * The {@link AuthorizationListener} is wired here because netty-socketio 2.x
 * exposes it on {@link Configuration}, not on the server instance.
 */
@org.springframework.context.annotation.Configuration
public class SocketIoConfig {

    @Bean
    public SocketIOServer socketIOServer(
            @Value("${socketio.host}") String host,
            @Value("${socketio.port}") int port,
            AuthorizationListener authorizationListener
    ) {
        Configuration config = new Configuration();
        config.setHostname(host);
        config.setPort(port);

        // Allow connections from any origin in dev — locked down via the JWT
        // handshake check, not CORS.
        config.setOrigin("*");

        // Ping interval / timeout match socket.io-client defaults.
        config.setPingInterval(25_000);
        config.setPingTimeout(60_000);

        config.setAuthorizationListener(authorizationListener);

        return new SocketIOServer(config);
    }
}
