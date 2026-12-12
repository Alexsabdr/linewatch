package com.linewatch.unit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A piece of equipment on the line. Units are ordered by {@code position} along the flow of material. */
@Entity
@Table(name = "production_units")
public class ProductionUnit {

    @Id
    private String id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UnitType type;

    @Column(nullable = false)
    private int position;

    protected ProductionUnit() {
    }

    public ProductionUnit(String id, String name, UnitType type, int position) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.position = position;
    }

    public String getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public UnitType getType() {
        return type;
    }

    public int getPosition() {
        return position;
    }
}
