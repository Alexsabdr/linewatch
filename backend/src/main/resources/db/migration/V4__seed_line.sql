INSERT INTO production_units (id, name, type, position) VALUES
    ('feeder-1',   'Питатель сырья',      'FEEDER',   1),
    ('press-1',    'Гидравлический пресс', 'PRESS',    2),
    ('oven-1',     'Печь обжига',          'OVEN',     3),
    ('cooler-1',   'Охладитель',           'COOLER',   4),
    ('conveyor-1', 'Ленточный конвейер',   'CONVEYOR', 5),
    ('packer-1',   'Упаковочный автомат',  'PACKER',   6);

INSERT INTO metric_channels (unit_id, metric, nominal, warn_low, warn_high, crit_low, crit_high) VALUES
    ('feeder-1',   'SPEED',       120, 90,   150,  60,   170),
    ('feeder-1',   'VIBRATION',   2.5, NULL, 6,    NULL, 9),
    ('press-1',    'PRESSURE',    180, 150,  210,  130,  230),
    ('press-1',    'TEMPERATURE', 55,  NULL, 75,   NULL, 90),
    ('press-1',    'VIBRATION',   3.5, NULL, 7,    NULL, 11),
    ('oven-1',     'TEMPERATURE', 850, 800,  900,  760,  940),
    ('oven-1',     'PRESSURE',    1.2, 0.9,  1.6,  0.7,  1.9),
    ('cooler-1',   'TEMPERATURE', 40,  NULL, 60,   NULL, 75),
    ('cooler-1',   'SPEED',       118, 90,   150,  60,   170),
    ('conveyor-1', 'SPEED',       118, 90,   150,  60,   170),
    ('conveyor-1', 'VIBRATION',   1.8, NULL, 5,    NULL, 8),
    ('packer-1',   'SPEED',       116, 90,   150,  60,   170),
    ('packer-1',   'TEMPERATURE', 35,  NULL, 55,   NULL, 70);
