package com.senai.projintrv;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan; // <-- Adicione este import

@SpringBootApplication
@ConfigurationPropertiesScan // <-- Adicione esta anotação aqui
public class ProjintrvApplication {

    public static void main(String[] args) {
        SpringApplication.run(ProjintrvApplication.class, args);
    }
}