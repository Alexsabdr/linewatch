package com.linewatch.api;

import com.linewatch.incident.IllegalIncidentTransitionException;
import com.linewatch.incident.IncidentNotFoundException;
import com.linewatch.telemetry.UnknownChannelException;
import jakarta.validation.ConstraintViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Maps domain errors to RFC 9457 problem responses, so the frontend gets one error format. */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(IncidentNotFoundException.class)
    ProblemDetail notFound(IncidentNotFoundException e) {
        return problem(HttpStatus.NOT_FOUND, "Инцидент не найден", e.getMessage());
    }

    @ExceptionHandler(IllegalIncidentTransitionException.class)
    ProblemDetail illegalTransition(IllegalIncidentTransitionException e) {
        return problem(HttpStatus.CONFLICT, "Недопустимая смена статуса", e.getMessage());
    }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    ProblemDetail concurrentChange(ObjectOptimisticLockingFailureException e) {
        return problem(HttpStatus.CONFLICT, "Инцидент уже изменён",
                "Другой оператор изменил инцидент. Обновите данные и повторите действие.");
    }

    @ExceptionHandler(UnknownChannelException.class)
    ProblemDetail unknownChannel(UnknownChannelException e) {
        return problem(HttpStatus.UNPROCESSABLE_ENTITY, "Неизвестный канал", e.getMessage());
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ProblemDetail invalidParameters(ConstraintViolationException e) {
        return problem(HttpStatus.BAD_REQUEST, "Некорректные параметры", e.getMessage());
    }

    private static ProblemDetail problem(HttpStatus status, String title, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        return problem;
    }
}
