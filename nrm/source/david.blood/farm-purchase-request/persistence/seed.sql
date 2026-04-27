-- Farm Purchase Request ΓÇö Seed Data
-- 7 categories + 16 sample catalog items

-- Categories (only insert if empty)
IF NOT EXISTS (SELECT 1 FROM Categories)
BEGIN
    SET IDENTITY_INSERT Categories ON;
    INSERT INTO Categories (Id, Name, Icon, SortOrder) VALUES
        (1, 'Farm Supplies',        'agriculture',    1),
        (2, 'Equipment & Parts',    'build',          2),
        (3, 'Feed & Nutrition',     'restaurant',     3),
        (4, 'Chemicals & Treatments','science',       4),
        (5, 'PPE & Safety',         'health_and_safety', 5),
        (6, 'Maintenance & Repair', 'handyman',       6),
        (7, 'Office Supplies',      'edit_note',      7);
    SET IDENTITY_INSERT Categories OFF;
END

-- Catalog Items (only insert if empty)
IF NOT EXISTS (SELECT 1 FROM CatalogItems)
BEGIN
    INSERT INTO CatalogItems (Name, Description, CategoryId, AllowedFarmTypes, AllowedFarmSizes, IsActive) VALUES
        -- Farm Supplies (1) -- all farm types
        ('Fence Posts',          'Galvanized steel T-posts, 6ft',                 1, NULL, NULL, 1),
        ('Hay Bales',           'Premium alfalfa hay, standard bale',             1, NULL, NULL, 1),
        ('Water Trough',        'Heavy-duty polyethylene, 100 gallon capacity',   1, NULL, 'Medium,Large', 1),
        -- Equipment & Parts (2)
        ('Hydraulic Hose',      'High-pressure replacement hose, 3/8" x 48"',    2, NULL, NULL, 1),
        ('Air Filter',          'Engine air filter for John Deere 6M series',     2, NULL, 'Medium,Large', 1),
        -- Feed & Nutrition (3) -- farm-type specific
        ('Swine Grower Feed',   'Complete grower ration, 50lb bag',               3, 'Nursery,Finishing', NULL, 1),
        ('Mineral Supplement',  'Trace mineral salt block, 50lb',                 3, NULL, NULL, 1),
        ('Electrolyte Pack',    'Oral electrolyte for livestock hydration',        3, 'Sow,Nursery', NULL, 1),
        -- Chemicals & Treatments (4)
        ('Iodine Solution',     'Povidone-iodine antiseptic, 1 gallon',           4, 'Sow', NULL, 1),
        ('Fly Spray',           'Premise fly control concentrate, 1 gallon',      4, NULL, NULL, 1),
        -- PPE & Safety (5) -- all types
        ('Nitrile Gloves',      'Disposable exam gloves, box of 100, large',      5, NULL, NULL, 1),
        ('Safety Goggles',      'Splash-proof chemical safety goggles',            5, NULL, NULL, 1),
        ('Ear Plugs',           'Foam ear plugs, 200-pair box',                    5, NULL, NULL, 1),
        -- Maintenance & Repair (6)
        ('Grease Cartridge',    'Multi-purpose lithium grease, 14oz',              6, NULL, NULL, 1),
        ('Welding Rods',        '6011 all-purpose welding electrodes, 5lb',        6, NULL, 'Large', 1),
        -- Office Supplies (7)
        ('Printer Paper',       'Letter size, 20lb, 500-sheet ream',               7, NULL, NULL, 1);
END
