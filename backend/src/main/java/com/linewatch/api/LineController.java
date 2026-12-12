package com.linewatch.api;

import com.linewatch.line.LineSnapshot;
import com.linewatch.line.LineStateService;
import com.linewatch.unit.LineCatalog;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class LineController {

    private final LineCatalog catalog;
    private final LineStateService state;

    public LineController(LineCatalog catalog, LineStateService state) {
        this.catalog = catalog;
        this.state = state;
    }

    /** Line configuration: units in flow order with their channels and limits. */
    @GetMapping("/units")
    public List<UnitView> units() {
        return catalog.units().stream()
                .map(u -> UnitView.of(u, catalog.channelsOf(u.getId())))
                .toList();
    }

    /** Current state, for the first render before the WebSocket stream takes over. */
    @GetMapping("/line/state")
    public LineSnapshot state() {
        return state.snapshot();
    }
}
