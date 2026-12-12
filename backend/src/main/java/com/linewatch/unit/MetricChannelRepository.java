package com.linewatch.unit;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MetricChannelRepository extends JpaRepository<MetricChannel, Long> {

    List<MetricChannel> findAllByUnitId(String unitId);
}
