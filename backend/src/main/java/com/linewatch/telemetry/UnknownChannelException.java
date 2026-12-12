package com.linewatch.telemetry;

public class UnknownChannelException extends RuntimeException {

    public UnknownChannelException(ChannelKey channel) {
        super("Unknown channel %s/%s".formatted(channel.unitId(), channel.metric()));
    }
}
