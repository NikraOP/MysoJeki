package com.example.stock.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

// Часы приложения. Все проверки сроков берут сегодняшнюю дату отсюда,
// поэтому в тестах их можно заменить на фиксированную дату.
@Configuration
public class ClockConfig {

    @Bean
    public Clock clock() {
        return Clock.systemDefaultZone();
    }
}