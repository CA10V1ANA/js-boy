package com.ravtec.delivery.config;

import org.flywaydb.database.postgresql.PostgreSQLConfigurationExtension;
import org.springframework.boot.autoconfigure.flyway.FlywayConfigurationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FlywayConfig {
    @Bean
    FlywayConfigurationCustomizer usePostgreSqlSessionLock() {
        // V23 alters the history table, so Flyway must migrate on the connection holding the lock.
        return configuration -> configuration.getPluginRegister()
            .getPlugin(PostgreSQLConfigurationExtension.class)
            .setTransactionalLock(false);
    }
}
