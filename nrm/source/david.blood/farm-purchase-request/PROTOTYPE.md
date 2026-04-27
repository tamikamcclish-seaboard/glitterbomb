# PROTOTYPE ΓÇö Farm Purchase Request System

## Screen Inventory

| # | Screen | Purpose | User Journey |
|---|--------|---------|-------------|
| S1 | Shop Home | Category grid + featured items + search | UJ-1 |
| S2 | Category View | Filtered product grid for a single category | UJ-1 |
| S3 | Shopping Cart (Slide-out) | Review items, adjust qty, submit request | UJ-2 |
| S4 | Catalog Management | Admin table ΓÇö add, edit, deactivate items | UJ-3 |
| S5 | Purchase Requests | Expandable request cards with line items | UJ-4 |
| M1 | Add/Edit Item Modal | Form: name, description, category, image URL | UJ-3 |

## User Flow

```
Farm Manager:
  [Login] ΓåÆ [S1 Shop Home]
                 Γö£ΓöÇΓöÇ Browse category ΓåÆ [S2 Category View]
                 Γöé                         ΓööΓöÇΓöÇ Add to Cart ΓåÆ [S3 Cart]
                 Γö£ΓöÇΓöÇ Search items ΓåÆ [S1 filtered results]
                 Γöé                    ΓööΓöÇΓöÇ Add to Cart ΓåÆ [S3 Cart]
                 ΓööΓöÇΓöÇ Cart icon ΓåÆ [S3 Cart]
                                   Γö£ΓöÇΓöÇ Adjust qty / Remove
                                   ΓööΓöÇΓöÇ Submit Request ΓåÆ Toast confirmation

Procurement Staff:
  [Login] ΓåÆ [S4 Catalog Management]
                 Γö£ΓöÇΓöÇ Add Item ΓåÆ [M1 Add Modal] ΓåÆ Save ΓåÆ Toast
                 Γö£ΓöÇΓöÇ Edit Item ΓåÆ [M1 Edit Modal] ΓåÆ Save ΓåÆ Toast
                 Γö£ΓöÇΓöÇ Deactivate Item ΓåÆ Toggle ΓåÆ Toast
                 ΓööΓöÇΓöÇ Nav ΓåÆ [S5 Requests]
                              Γö£ΓöÇΓöÇ Expand request ΓåÆ view line items
                              ΓööΓöÇΓöÇ Mark as Received ΓåÆ Toast
```

## Screen Wireframes

### S1 ΓÇö Shop Home (Farm Manager)

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé ≡ƒî╛ Farm Procurement    [  ≡ƒöì Search items...        ]  ≡ƒ¢Æ  JD Γöé  ΓåÉ Gradient header
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé SHOP     Γöé  Shop                                               Γöé
Γöé Γû╕ All    Γöé  Browse categories or search for items.             Γöé
Γöé Γû╕ Farm   Γöé                                                     Γöé
Γöé Γû╕ Equip  Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉΓöé
Γöé Γû╕ Feed   Γöé  Γöé ≡ƒî┐       Γöé Γöé ≡ƒöº       Γöé Γöé ≡ƒì╜∩╕Å       Γöé Γöé ≡ƒº¬     ΓöéΓöé
Γöé Γû╕ Chem   Γöé  Γöé Farm     Γöé Γöé EquipmentΓöé Γöé Feed &   Γöé Γöé Chem & ΓöéΓöé
Γöé Γû╕ PPE    Γöé  Γöé Supplies Γöé Γöé & Parts  Γöé Γöé NutritionΓöé Γöé Treat  ΓöéΓöé
Γöé Γû╕ Maint  Γöé  Γöé 4 items  Γöé Γöé 3 items  Γöé Γöé 2 items  Γöé Γöé 2 itemsΓöéΓöé
Γöé Γû╕ Office Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿΓöé
Γöé          Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ            Γöé
Γöé          Γöé  Γöé ≡ƒª║       Γöé Γöé ≡ƒö⌐       Γöé Γöé ≡ƒô¥       Γöé            Γöé
Γöé          Γöé  Γöé PPE &    Γöé Γöé Maint &  Γöé Γöé Office   Γöé            Γöé
Γöé          Γöé  Γöé Safety   Γöé Γöé Repair   Γöé Γöé Supplies Γöé            Γöé
Γöé          Γöé  Γöé 2 items  Γöé Γöé 2 items  Γöé Γöé 2 items  Γöé            Γöé
Γöé          Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ            Γöé
Γöé          Γöé                                                     Γöé
Γöé          Γöé  Featured Items                                     Γöé
Γöé          Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ  Γöé
Γöé          Γöé  Γöé  [img]  Γöé Γöé  [img]  Γöé Γöé  [img]  Γöé Γöé  [img]  Γöé  Γöé
Γöé          Γöé  Γöé Vinyl   Γöé Γöé Hay BaleΓöé Γöé Wire    Γöé Γöé Drill   Γöé  Γöé
Γöé          Γöé  Γöé Gloves  Γöé Γöé Twine   Γöé Γöé Pliers  Γöé Γöé Bits    Γöé  Γöé
Γöé          Γöé  Γöé Farm S. Γöé Γöé Farm S. Γöé Γöé Equip.  Γöé Γöé Equip.  Γöé  Γöé
Γöé          Γöé  Γöé[Add Cart]Γöé Γöé[Add Cart]Γöé Γöé[Add Cart]Γöé Γöé[Add Cart]Γöé  Γöé
Γöé          Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ  Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

### S3 ΓÇö Shopping Cart (Slide-out Panel)

```
                                      ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
                                      Γöé Shopping Cart          Γ£ò Γöé
                                      Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
                                      Γöé [icon] Vinyl Gloves      Γöé
                                      Γöé        Farm Supplies      Γöé
                                      Γöé             [ΓêÆ] 10 [+] ≡ƒùæΓöé
                                      ΓöéΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöé
                                      Γöé [icon] Hard Hat ΓÇö White   Γöé
                                      Γöé        PPE & Safety       Γöé
                                      Γöé             [ΓêÆ]  5 [+] ≡ƒùæΓöé
                                      ΓöéΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöé
                                      Γöé                          Γöé
                                      Γöé                          Γöé
                                      Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
                                      Γöé Total Items         15   Γöé
                                      Γöé [    Submit Request   ]  Γöé
                                      ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

### S4 ΓÇö Catalog Management (Procurement Staff)

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé ≡ƒî╛ Farm Procurement    [  ≡ƒöì Search catalog...      ]      PS Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé ADMIN    Γöé  Catalog Management                                 Γöé
Γöé Γû╕ CatalogΓöé  [≡ƒöì Search catalog...    ]  [+ Add Item]          Γöé
Γöé Γû╕ Reqs   Γöé                                                     Γöé
Γöé          Γöé ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉΓöé
Γöé          Γöé Γöé ITEM              Γöé CATEGORY    Γöé STATUS Γöé ACTIONSΓöéΓöé
Γöé          Γöé Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñΓöé
Γöé          Γöé Γöé Vinyl Gloves      Γöé Farm Supply Γöé ΓùÅ Act  Γöé Γ£Å∩╕Å ≡ƒæü∩╕Å  ΓöéΓöé
Γöé          Γöé Γöé Hay Bale Twine    Γöé Farm Supply Γöé ΓùÅ Act  Γöé Γ£Å∩╕Å ≡ƒæü∩╕Å  ΓöéΓöé
Γöé          Γöé Γöé Wire Fence Pliers Γöé Equipment   Γöé ΓùÅ Act  Γöé Γ£Å∩╕Å ≡ƒæü∩╕Å  ΓöéΓöé
Γöé          Γöé Γöé Welding Gloves    Γöé PPE & Safet Γöé ΓùÅ Inac Γöé Γ£Å∩╕Å ≡ƒæü∩╕Å  ΓöéΓöé
Γöé          Γöé ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿΓöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

### S5 ΓÇö Purchase Requests (Procurement Staff)

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé ADMIN    Γöé  Purchase Requests                                  Γöé
Γöé Γû╕ CatalogΓöé                                                     Γöé
Γöé Γû╕ Reqs   Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   Γöé
Γöé          Γöé  Γöé [JD] John Daniels                  ΓÜá Pending Γöé   Γöé
Γöé          Γöé  Γöé      Site 12 ┬╖ Apr 12 ┬╖ 3 items        Γû╝    Γöé   Γöé
Γöé          Γöé  Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ   Γöé
Γöé          Γöé  Γöé  Item                          Qty           Γöé   Γöé
Γöé          Γöé  Γöé  Vinyl Gloves (Box/100)         10           Γöé   Γöé
Γöé          Γöé  Γöé  Iodine Disinfectant 1gal        3           Γöé   Γöé
Γöé          Γöé  Γöé  Hard Hat ΓÇö White                 5           Γöé   Γöé
Γöé          Γöé  Γöé  [Γ£ö Mark as Received]                        Γöé   Γöé
Γöé          Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ   Γöé
Γöé          Γöé                                                     Γöé
Γöé          Γöé  ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   Γöé
Γöé          Γöé  Γöé [SM] Sarah Miller              Γ£ö Received    Γöé   Γöé
Γöé          Γöé  Γöé      Site 7 ┬╖ Apr 11 ┬╖ 2 items       Γû╝      Γöé   Γöé
Γöé          Γöé  ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ   Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

### M1 ΓÇö Add/Edit Item Modal

```
               ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
               Γöé Add New Item                  Γ£ò Γöé
               Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
               Γöé ITEM NAME                       Γöé
               Γöé [________________________]      Γöé
               Γöé                                 Γöé
               Γöé DESCRIPTION                     Γöé
               Γöé [________________________]      Γöé
               Γöé [________________________]      Γöé
               Γöé                                 Γöé
               Γöé CATEGORY                        Γöé
               Γöé [Farm Supplies           Γû╝]     Γöé
               Γöé                                 Γöé
               Γöé IMAGE URL (OPTIONAL)            Γöé
               Γöé [https://...             ]      Γöé
               Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
               Γöé           [Cancel] [+ Add Item] Γöé
               ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

## Component Library

| Component | Used In | Notes |
|-----------|---------|-------|
| CategoryCard | S1 | Clickable card with icon, title, item count; top border accent |
| ProductCard | S1, S2 | Image area, title, desc, category chip, add-to-cart button |
| CartPanel | S3 | Slide-out from right with backdrop blur overlay |
| CartItem | S3 | Row with icon, name, qty controls (+/ΓêÆ), remove button |
| DataTable | S4 | Sortable admin table with status chips and action buttons |
| RequestCard | S5 | Expandable card with avatar, metadata, status chip |
| Modal | M1 | Backdrop blur, spring animation, form layout |
| Toast | All | Slide-in notification from top-right with auto-dismiss |
| StatusChip | S4, S5 | Pill with semantic color (active/inactive, pending/received) |
| SearchBar | Header | Pill-shaped translucent input in header gradient |
| SideNav | All | Left accordion navigation with active state indicator |

## Interaction Notes

| Interaction | Behavior |
|-------------|----------|
| Add to Cart | Item added with quantity 1; toast confirms; badge updates with animation |
| Cart qty +/ΓêÆ | Immediate update; removing below 1 removes item |
| Submit Request | Clears cart, closes panel, shows success toast |
| Category click | Navigates to filtered product grid |
| Search | Real-time filtering across name and description |
| Request expand | Accordion toggle with slide animation |
| Mark Received | Status changes from Pending (orange) to Received (green) |
| Add/Edit Item | Modal with spring animation; form fields; save updates table |
| Deactivate Item | Toggle ΓÇö inactive items hidden from shop, visible in admin |
| Role Switcher | Prototype-only control to toggle between Farm Manager and Procurement views |

## Accessibility Considerations

| Area | Approach |
|------|----------|
| Keyboard | All interactive elements focusable; modals trap focus; Escape closes overlays |
| Screen readers | Semantic HTML (nav, main, button, table); ARIA labels on icon-only buttons |
| Color | Status chips use color + text + icon (never color alone); 4.5:1 contrast ratios |
| Motion | Animations respect `prefers-reduced-motion`; transitions are subtle, not disorienting |
| Touch targets | Minimum 44px tap targets for mobile/tablet; qty buttons adequately sized |

## Open Design Questions

| # | Question |
|---|----------|
| DQ-1 | Should the header search also be available for Procurement Staff catalog management, or only for Farm Managers? |
| DQ-2 | Should submitted requests show a confirmation page/screen, or is the toast notification sufficient? |
