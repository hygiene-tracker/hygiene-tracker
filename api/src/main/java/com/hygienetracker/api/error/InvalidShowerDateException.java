package com.hygienetracker.api.error;

public class InvalidShowerDateException extends RuntimeException {

    public InvalidShowerDateException(String message) {
        super(message);
    }
}