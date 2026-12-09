package com.fitzone;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FitzoneApplication {
    public static void main(String[] args) {
        SpringApplication.run(FitzoneApplication.class, args);
    }
}
