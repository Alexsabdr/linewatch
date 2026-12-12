package com.linewatch.api;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/** A stable page shape for the API instead of serializing Spring's PageImpl. */
public record PageView<T>(List<T> items, int page, int size, long total) {

    public static <E, T> PageView<T> of(Page<E> page, Function<E, T> mapper) {
        return new PageView<>(page.map(mapper).getContent(), page.getNumber(), page.getSize(), page.getTotalElements());
    }
}
