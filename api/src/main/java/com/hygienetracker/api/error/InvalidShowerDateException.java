package com.hygienetracker.api.error;

/** Thrown when a shower's date is more than one day from today; returned as a 400 on {@code localDate}. */
public class InvalidShowerDateException extends RuntimeException {

    public InvalidShowerDateException(String message) {
        super(message);
    }
}