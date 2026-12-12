package com.linewatch.unit;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductionUnitRepository extends JpaRepository<ProductionUnit, String> {

    List<ProductionUnit> findAllByOrderByPositionAsc();
}
