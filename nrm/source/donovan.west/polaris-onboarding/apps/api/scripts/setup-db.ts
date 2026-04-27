/**
 * @module setup-db
 * Initialize the SQLite database and seed with initial security groups.
 */
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = process.env.DB_PATH || './data/polaris-onboarding.db';

const INITIAL_SECURITY_GROUPS = [
  'Owners/Builders',
  'Sr Directors',
  'Vets',
  'Production Managers',
  'Sow Farms',
  'Growing Pig (Seaboard)',
  'Growing Pig (Contract)',
  'Feed mill (Seaboard)',
  'Feed mill (contract)',
  'Transportation/Scheduling Managers',
  'Maintenance (Seaboard)',
  'Maintenance (Contract)',
  'RNG',
  'External (not listed above)',
  'Internal Drivers (all)',
  'Contract Drivers (all)',
  'Warehouse',
  'Safety',
  'Other Support Services',
];

function setup(): void {
  console.log('Setting up Polaris Onboarding database...');

  // Ensure data directory exists
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log(`Created directory: ${dataDir}`);
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS domains (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      domain_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE,
      UNIQUE(domain_id, name)
    );

    CREATE TABLE IF NOT EXISTS security_group_approvers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      security_group_id INTEGER NOT NULL,
      email TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (security_group_id) REFERENCES security_groups(id) ON DELETE CASCADE,
      UNIQUE(security_group_id, email)
    );

    CREATE TABLE IF NOT EXISTS locations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS onboarding_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      locations TEXT,
      contract_company_name TEXT,
      security_group_id INTEGER NOT NULL,
      security_group_name TEXT NOT NULL,
      submitted_at TEXT NOT NULL,
      submitted_by TEXT NOT NULL,
      FOREIGN KEY (security_group_id) REFERENCES security_groups(id)
    );

    CREATE TABLE IF NOT EXISTS allowed_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL DEFAULT '',
      is_admin INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  console.log('Tables created.');

  // Seed default settings
  db.prepare(
    "INSERT OR IGNORE INTO app_settings (key, value) VALUES ('open_access', '0')"
  ).run();

  // Migration: rename premises column to locations if needed
  try {
    const columns = db.pragma('table_info(onboarding_requests)') as any[];
    const hasPremises = columns.some((c: any) => c.name === 'premises');
    const hasLocations = columns.some((c: any) => c.name === 'locations');
    if (hasPremises && !hasLocations) {
      db.exec('ALTER TABLE onboarding_requests RENAME COLUMN premises TO locations');
      console.log('Migrated: renamed premises column to locations.');
    }
  } catch {
    // Column already correct or table is new
  }

  // Migration: add approval workflow columns
  try {
    const cols = db.pragma('table_info(onboarding_requests)') as any[];
    const colNames = cols.map((c: any) => c.name as string);

    if (!colNames.includes('status')) {
      db.exec("ALTER TABLE onboarding_requests ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'");
      console.log('Migrated: added status column to onboarding_requests.');
    }
    if (!colNames.includes('approval_token')) {
      db.exec('ALTER TABLE onboarding_requests ADD COLUMN approval_token TEXT');
      console.log('Migrated: added approval_token column to onboarding_requests.');
    }
    if (!colNames.includes('approved_at')) {
      db.exec('ALTER TABLE onboarding_requests ADD COLUMN approved_at TEXT');
      console.log('Migrated: added approved_at column to onboarding_requests.');
    }
    if (!colNames.includes('approved_by')) {
      db.exec('ALTER TABLE onboarding_requests ADD COLUMN approved_by TEXT');
      console.log('Migrated: added approved_by column to onboarding_requests.');
    }

    db.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_onboarding_approval_token ON onboarding_requests(approval_token) WHERE approval_token IS NOT NULL'
    );
    console.log('Migrated: ensured approval_token unique index.');
  } catch (err) {
    console.warn('Approval workflow migration warning:', (err as Error).message);
  }

  // Migration: add is_admin column to allowed_users (default 1 = admin for existing users)
  try {
    const auCols = db.pragma('table_info(allowed_users)') as any[];
    const auColNames = auCols.map((c: any) => c.name as string);

    if (!auColNames.includes('is_admin')) {
      db.exec('ALTER TABLE allowed_users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 1');
      console.log('Migrated: added is_admin column to allowed_users (existing users set to admin).');
    }
  } catch (err) {
    console.warn('is_admin migration warning:', (err as Error).message);
  }

  // Migration: add domain_id column to security_groups and create "Live" domain for existing groups
  try {
    const sgCols = db.pragma('table_info(security_groups)') as any[];
    const sgColNames = sgCols.map((c: any) => c.name as string);

    if (!sgColNames.includes('domain_id')) {
      // Create domains table if it doesn't exist (in case of older DB)
      db.exec(`
        CREATE TABLE IF NOT EXISTS domains (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          created_at TEXT NOT NULL
        )
      `);

      // Create "Live" domain
      const now = new Date().toISOString();
      db.prepare("INSERT OR IGNORE INTO domains (name, created_at) VALUES ('Live', ?)").run(now);
      const liveDomain = db.prepare("SELECT id FROM domains WHERE name = 'Live'").get() as { id: number };

      // Add domain_id column with the Live domain as default
      db.exec(`ALTER TABLE security_groups ADD COLUMN domain_id INTEGER NOT NULL DEFAULT ${liveDomain.id}`);

      // Drop old unique constraint on name and add new one on (domain_id, name)
      // SQLite doesn't support DROP CONSTRAINT, but the new CREATE TABLE already has it for fresh DBs
      console.log('Migrated: added domain_id to security_groups, assigned existing groups to "Live" domain.');
    }
  } catch (err) {
    console.warn('domain_id migration warning:', (err as Error).message);
  }

  // Seed domains (skip if already present)
  const domainCount = (
    db.prepare('SELECT COUNT(*) as count FROM domains').get() as any
  ).count;

  if (domainCount === 0) {
    const now = new Date().toISOString();
    db.prepare("INSERT INTO domains (name, created_at) VALUES ('Live', ?)").run(now);
    console.log('Seeded 1 domain (Live).');
  } else {
    console.log(`Skipping seed — ${domainCount} domains already exist.`);
  }

  // Seed security groups (skip if already present)
  const existingCount = (
    db.prepare('SELECT COUNT(*) as count FROM security_groups').get() as any
  ).count;

  if (existingCount === 0) {
    const liveDomain = db.prepare("SELECT id FROM domains WHERE name = 'Live'").get() as { id: number };
    const insert = db.prepare(
      'INSERT INTO security_groups (domain_id, name, created_at) VALUES (?, ?, ?)'
    );
    const now = new Date().toISOString();

    const insertAll = db.transaction(() => {
      for (const name of INITIAL_SECURITY_GROUPS) {
        insert.run(liveDomain.id, name, now);
      }
    });
    insertAll();
    console.log(`Seeded ${INITIAL_SECURITY_GROUPS.length} security groups under "Live" domain.`);
  } else {
    console.log(
      `Skipping seed — ${existingCount} security groups already exist.`
    );
  }

  // Seed allowed users (skip if already present)
  const allowedCount = (
    db.prepare('SELECT COUNT(*) as count FROM allowed_users').get() as any
  ).count;

  if (allowedCount === 0) {
    const insertUser = db.prepare(
      'INSERT INTO allowed_users (email, name, is_admin, created_at) VALUES (?, ?, ?, ?)'
    );
    const now2 = new Date().toISOString();
    insertUser.run('donovan.west@seaboardfoods.com', 'Donovan West', 1, now2);
    console.log('Seeded 1 allowed user.');
  } else {
    console.log(`Skipping seed — ${allowedCount} allowed users already exist.`);
  }

  // Seed locations (skip if already present)
  const locationCount = (
    db.prepare('SELECT COUNT(*) as count FROM locations').get() as any
  ).count;

  if (locationCount === 0) {
    const insertLocation = db.prepare(
      'INSERT INTO locations (name, created_at) VALUES (?, ?)'
    );
    const now3 = new Date().toISOString();

    const insertAllLocations = db.transaction(() => {
      for (const name of INITIAL_LOCATIONS) {
        insertLocation.run(name, now3);
      }
    });
    insertAllLocations();
    console.log(`Seeded ${INITIAL_LOCATIONS.length} locations.`);
  } else {
    console.log(`Skipping seed — ${locationCount} locations already exist.`);
  }

  db.close();
  console.log('Database setup complete.');
}

const INITIAL_LOCATIONS = [
  'Farm 1','Farm 3','Farm 4','Farm 5','Farm 6','Farm 7','Farm 8','Farm 9','Farm 10','Farm 11',
  'Farm 12','Farm 13','Farm 14','Farm 15','Farm 16','Farm 17','Farm 18','Farm 19','Farm 20','Farm 21',
  'Farm 22','Farm 23','Farm 24','Farm 25','Farm 28','Farm 29','Farm 30','Farm 31','Farm 33','Farm 34',
  'Farm 35','Farm 36','Farm 37','Farm 38','Farm 39','Farm 40','Farm 41','Farm 42','Farm 43','Farm 44',
  'Farm 45','Farm 46','Farm 47','Farm 48','Farm 49','Farm 51','Farm 52','Farm 53','Farm 54','Farm 55',
  'Farm 56','Farm 57','Farm 58','Farm 59','Farm 60','Farm 61','Farm 62','Farm 63','Farm 64','Farm 65',
  'Farm 66','Farm 67','Farm 68','Farm 69','Farm 70','Farm 71','Farm 72','Farm 73','Farm 74','Farm 75',
  'Farm 76','Farm 77','Farm 78','Farm 79','Farm 80','Farm 81','Farm 82','Farm 83','Farm 84','Farm 85',
  'Farm 86','Farm 87','Farm 88','Farm 89','Farm 91','Farm 92','Farm 93','Farm 94','Farm 95','Farm 96',
  'Farm 97','Farm 98','Farm 99','Farm 100','Farm 101','Farm 102','Farm 103','Farm 104','Farm 105',
  'Farm 106','Farm 107','Farm 108','Farm 109','Farm 110','Farm 111','Farm 112','Farm 113','Farm 114',
  'Farm 115','Farm 116','Farm 117','Farm 118','Farm 119','Farm 120','Farm 121','Farm 122','Farm 123',
  'Farm 124','Farm 125','Farm 126','Farm 127','Farm 128','Farm 129','Farm 131','Farm 132','Farm 133',
  'Farm 134','Farm 135','Farm 136','Farm 137','Farm 138','Farm 139','Farm 141','Farm 142','Farm 143',
  'Farm 144','Farm 145','Farm 146','Farm 147','Farm 150','Farm 151','Farm 152','Farm 153','Farm 154',
  'Farm 155','Farm 156','Farm 157','Farm 158','Farm 159','Farm 160','Farm 161','Farm 162','Farm 163',
  'Farm 164','Farm 165','Farm 166','Farm 167','Farm 168','Farm 170','Farm 171','Farm 172','Farm 173',
  'Farm 174','Farm 175','Farm 176','Farm 177','Farm 178','Farm 179','Farm 180','Farm 181','Farm 182',
  'Farm 183','Farm 184','Farm 185','Farm 186','Farm 187','Farm 188','Farm 189','Farm 190','Farm 191',
  'Farm 192','Farm 193','Farm 194','Farm 195','Farm 196','Farm 197','Farm 198','Farm 199','Farm 200',
  'Farm 201','Farm 202','Farm 203','Farm 204','Farm 205','Farm 207','Farm 208','Farm 209','Farm 210',
  'Farm 211','Farm 212','Farm 213','Farm 214','Farm 215','Farm 216','Farm 217','Farm 218','Farm 219',
  'Farm 220','Farm 221','Farm 223','Farm 225','Farm 227','Farm 228','Farm 229','Farm 230','Farm 231',
  'Farm 232','Farm 233','Farm 234','Farm 235','Farm 236','Farm 238','Farm 239','Farm 240','Farm 241',
  'Farm 242','Farm 244','Farm 245','Farm 246','Farm 247','Farm 248','Farm 249','Farm 250','Farm 251',
  'Farm 252','Farm 253','Farm 254','Farm 255','Farm 256','Farm 257','Farm 258','Farm 259','Farm 260',
  'Farm 261','Farm 262','Farm 263','Farm 264','Farm 265','Farm 266','Farm 267','Farm 268','Farm 269',
  'Farm 270','Farm 271','Farm 272','Farm 273','Farm 274','Farm 275','Farm 276','Farm 277','Farm 278',
  'Farm 279','Farm 280','Farm 281','Farm 282','Farm 283','Farm 284','Farm 285','Farm 286','Farm 287',
  'Farm 288','Farm 289','Farm 290','Farm 291','Farm 292','Farm 293','Farm 294','Farm 295','Farm 296',
  'Farm 297','Farm 298','Farm 299','Farm 300','Farm 301','Farm 302','Farm 303','Farm 304','Farm 305',
  'Farm 306','Farm 307','Farm 308','Farm 309','Farm 310','Farm 311','Farm 312','Farm 313','Farm 314',
  'Farm 315','Farm 316','Farm 317','Farm 318','Farm 319','Farm 320','Farm 321','Farm 322','Farm 323',
  'Farm 324','Farm 325','Farm 326','Farm 327','Farm 328','Farm 329','Farm 330','Farm 331','Farm 332',
  'Farm 333','Farm 334','Farm 335','Farm 336','Farm 337','Farm 338','Farm 339','Farm 340','Farm 341',
  'Farm 342','Farm 343','Farm 344','Farm 345','Farm 346','Farm 347','Farm 348','Farm 349','Farm 350',
  'Farm 351','Farm 352','Farm 353','Farm 354','Farm 355','Farm 356','Farm 357','Farm 358','Farm 359',
  'Farm 360','Farm 361','Farm 362','Farm 363','Farm 364','Farm 365','Farm 366','Farm 367','Farm 368',
  'Farm 369','Farm 370','Farm 371','Farm 372','Farm 373','Farm 374','Farm 375','Farm 376','Farm 377',
  'Farm 378','Farm 379','Farm 380','Farm 381','Farm 382','Farm 383','Farm 384','Farm 385','Farm 386',
  'Farm 387','Farm 388','Farm 389','Farm 390','Farm 391','Farm 392','Farm 393','Farm 394','Farm 395',
  'Farm 396','Farm 397','Farm 398','Farm 399','Farm 400','Farm 401','Farm 402','Farm 403','Farm 404',
  'Farm 405','Farm 406','Farm 407','Farm 408','Farm 409','Farm 410','Farm 411','Farm 412','Farm 413',
  'Farm 414','Farm 415','Farm 416','Farm 417','Farm 418','Farm 419','Farm 420','Farm 421','Farm 422',
  'Farm 423','Farm 424','Farm 425','Farm 426','Farm 427','Farm 428','Farm 429','Farm 430','Farm 431',
  'Farm 432','Farm 433','Farm 434','Farm 435','Farm 436','Farm 437','Farm 438','Farm 439','Farm 440',
  'Farm 441','Farm 442','Farm 443','Farm 444','Farm 445','Farm 446','Farm 447','Farm 448','Farm 449',
  'Farm 450','Farm 451','Farm 452','Farm 453','Farm 454','Farm 455','Farm 456','Farm 457','Farm 458',
  'Farm 459','Farm 460','Farm 461','Farm 462','Farm 463','Farm 464','Farm 465','Farm 466','Farm 467',
  'Farm 468','Farm 469','Farm 470','Farm 471','Farm 472','Farm 473','Farm 474','Farm 475','Farm 476',
  'Farm 477','Farm 478','Farm 479','Farm 480','Farm 481','Farm 483','Farm 484','Farm 485','Farm 486',
  'Farm 487','Farm 488','Farm 489','Farm 490','Farm 491','Farm 492','Farm 493','Farm 494','Farm 495',
  'Farm 496','Farm 497','Farm 498','Farm 499','Farm 501','Farm 502','Farm 503','Farm 504','Farm 505',
  'Farm 506','Farm 507','Farm 508','Farm 509','Farm 510','Farm 511','Farm 512','Farm 521','Farm 522',
  'Farm 523','Farm 524','Farm 525','Farm 526','Farm 527','Farm 528','Farm 529','Farm 530','Farm 531',
  'Farm 532','Farm 533','Farm 535','Farm 536','Farm 537','Farm 538','Farm 539','Farm 540','Farm 541',
  'Farm 542','Farm 543','Farm 544','Farm 545','Farm 547','Farm 548','Farm 549','Farm 550','Farm 551',
  'Farm 552','Farm 553','Farm 554','Farm 555','Farm 556','Farm 557','Farm 558','Farm 559','Farm 560',
  'Farm 561','Farm 562','Farm 563','Farm 564','Farm 565','Farm 566','Farm 567','Farm 568','Farm 569',
  'Farm 570','Farm 571','Farm 572','Farm 573','Farm 574','Farm 575','Farm 576','Farm 577','Farm 578',
  'Farm 579','Farm 580','Farm 581','Farm 582','Farm 583','Farm 584','Farm 585','Farm 586','Farm 587',
  'Farm 588','Farm 589','Farm 590','Farm 591','Farm 592','Farm 593','Farm 594','Farm 595','Farm 596',
  'Farm 597','Farm 598','Farm 600','Farm 601','Farm 602','Farm 603','Farm 604','Farm 605','Farm 606',
  'Farm 607','Farm 608','Farm 609','Farm 610','Farm 611','Farm 612','Farm 613','Farm 614','Farm 615',
  'Farm 616','Farm 617','Farm 618','Farm 619','Farm 620','Farm 621','Farm 622','Farm 623','Farm 624',
  'Farm 625','Farm 626','Farm 627','Farm 628','Farm 629','Farm 630','Farm 631','Farm 632','Farm 633',
  'Farm 634','Farm 635','Farm 636','Farm 637','Farm 638','Farm 639','Farm 640','Farm 641','Farm 642',
  'Farm 643','Farm 644','Farm 645','Farm 646','Farm 647','Farm 648','Farm 649','Farm 650','Farm 651',
  'Farm 652','Farm 653','Farm 654','Farm 655','Farm 656','Farm 657','Farm 658','Farm 659','Farm 660',
  'Farm 661','Farm 662','Farm 663','Farm 664','Farm 665','Farm 666','Farm 667','Farm 668','Farm 669',
  'Farm 670','Farm 671','Farm 672','Farm 673','Farm 674','Farm 675','Farm 676','Farm 677','Farm 678',
  'Farm 679','Farm 680','Farm 681','Farm 682','Farm 683','Farm 684','Farm 685','Farm 686','Farm 687',
  'Farm 688','Farm 689','Farm 690','Farm 691','Farm 692','Farm 693','Farm 694','Farm 695','Farm 696',
  'Farm 697','Farm 698','Farm 699','Farm 700','Farm 701','Farm 702','Farm 703','Farm 704','Farm 705',
  'Farm 706','Farm 707','Farm 708','Farm 709','Farm 710','Farm 711','Farm 712','Farm 713','Farm 714',
  'Farm 715','Farm 716','Farm 717','Farm 718','Farm 719','Farm 720','Farm 721','Farm 722','Farm 723',
  'Farm 724','Farm 725','Farm 726','Farm 727','Farm 728','Farm 729','Farm 730','Farm 731','Farm 732',
  'Farm 733','Farm 734','Farm 735','Farm 736','Farm 737','Farm 738','Farm 739','Farm 740','Farm 741',
  'Farm 742','Farm 743','Farm 744','Farm 745','Farm 746','Farm 747','Farm 748','Farm 749','Farm 750',
  'Farm 751','Farm 752','Farm 753','Farm 754','Farm 755','Farm 756','Farm 757','Farm 758','Farm 759',
  'Farm 760','Farm 761','Farm 762','Farm 763','Farm 764','Farm 765','Farm 766','Farm 767','Farm 768',
  'Farm 769','Farm 770','Farm 771','Farm 772','Farm 773','Farm 774','Farm 775','Farm 776','Farm 777',
  'Farm 778','Farm 779','Farm 780','Farm 781','Farm 782','Farm 783','Farm 784','Farm 785','Farm 786',
  'Farm 787','Farm 788','Farm 789','Farm 790','Farm 791','Farm 792','Farm 793','Farm 794','Farm 795',
  'Farm 796','Farm 797','Farm 798','Farm 799','Farm 800','Farm 801','Farm 802','Farm 803','Farm 804',
  'Farm 805','Farm 806','Farm 807','Farm 808','Farm 809','Farm 810','Farm 811','Farm 812','Farm 813',
  'Farm 814','Farm 815','Farm 816','Farm 817','Farm 818','Farm 819','Farm 820','Farm 821','Farm 822',
  'Farm 823','Farm 824','Farm 825','Farm 826','Farm 827','Farm 828','Farm 829','Farm 830','Farm 831',
  'Farm 832','Farm 833','Farm 834','Farm 835','Farm 836','Farm 837','Farm 838','Farm 839','Farm 840',
  'Farm 841','Farm 842','Farm 843','Farm 844','Farm 845','Farm 846','Farm 847','Farm 848','Farm 849',
  'Farm 850','Farm 851','Farm 852','Farm 853','Farm 854','Farm 855','Farm 856','Farm 857','Farm 858',
  'Farm 859','Farm 860','Farm 861','Farm 862','Farm 863','Farm 864','Farm 865','Farm 866','Farm 867',
  'Farm 868','Farm 869','Farm 870','Farm 871','Farm 872','Farm 873','Farm 874','Farm 875','Farm 876',
  'Farm 877','Farm 878','Farm 879','Farm 880','Farm 881','Farm 882','Farm 883','Farm 884','Farm 885',
  'Farm 886','Farm 887','Farm 888','Farm 889','Farm 890','Farm 891','Farm 892','Farm 893','Farm 894',
  'Farm 895','Farm 896','Farm 897','Farm 898','Farm 899','Farm 900','Farm 901','Farm 902','Farm 903',
  'Farm 904','Farm 905','Farm 906','Farm 907','Farm 908','Farm 909','Farm 910','Farm 911','Farm 912',
  'Farm 913','Farm 914','Farm 915','Farm 916','Farm 917','Farm 918','Farm 919','Farm 920','Farm 921',
  'Farm 922','Farm 923','Farm 924','Farm 925','Farm 926','Farm 927','Farm 928','Farm 929','Farm 930',
  'Farm 931','Farm 932','Farm 933','Farm 934','Farm 935','Farm 936','Farm 937','Farm 938','Farm 939',
  'Farm 940','Farm 941','Farm 942','Farm 943','Farm 944','Farm 945','Farm 946','Farm 947','Farm 948',
  'Farm 949','Farm 950','Farm 951','Farm 952','Farm 953','Farm 954','Farm 955','Farm 956','Farm 957',
  'Farm 958','Farm 959','Farm 960','Farm 961','Farm 962','Farm 963','Farm 964','Farm 965','Farm 966',
  'Farm 967','Farm 968','Farm 969','Farm 970','Farm 971','Farm 972','Farm 973','Farm 974','Farm 975',
  'Farm 976','Farm 977','Farm 978','Farm 979','Farm 980','Farm 981','Farm 982','Farm 983','Farm 984',
  'Farm 985','Farm 986','Farm 987','Farm 988','Farm 989','Farm 990','Farm 991','Farm 992','Farm 993',
  'Farm 994','Farm 995','Farm 996','Farm 997','Farm 999','Farm 1066','Farm 1067','Farm 1068','Farm 1069',
  'Farm 1070','Farm 1071','Farm 1072','Farm 1073','Farm 1090','Farm 1201','Farm 1202','Farm 1203',
  'Farm 1204','Farm 1205','Farm 1206','Farm 1207','Farm 1208','Farm 1209','Farm 1210','Farm 1211',
  'Farm 1212','Farm 1213','Farm 1214','Farm 1215','Farm 1216','Farm 1217','Farm 1218','Farm 1219',
  'Farm 1220','Farm 1221','Farm 1222','Farm 1223','Farm 1224','Farm 1225','Farm 1226','Farm 1227',
  'Farm 1228','Farm 1229','Farm 1230','Farm 1231','Farm 1232','Farm 1233','Farm 1234','Farm 1235',
  'Farm 1236','Farm 1237','Farm 1238','Farm 1239','Farm 1240','Farm 1241','Farm 1242','Farm 1243',
  'Farm 1244','Farm 1245','Farm 1246','Farm 1251','Farm 1252','Farm 1253','Farm 1254','Farm 1255',
  'Farm 1257','Farm 1258','Farm 1259','Farm 1260','Farm 1262','Farm 1264','Farm 1265','Farm 1266',
  'Farm 1267','Farm 1268','Farm 1269','Farm 1270','Farm 1271','Farm 1272','Farm 1273','Farm 1274',
  'Farm 1276','Farm 1277','Farm 1278','Farm 1301','Farm 1302','Farm 1303','Farm 1304','Farm 1305',
  'Farm 1306','Farm 1307','Farm 1408','Farm 1409','Farm 1466','Farm 1467','Farm 1468','Farm 1469',
  'Farm 1470','Farm 2006','Farm 2010','Farm 2011','Farm 2012','Farm 2013','Farm 2017','Farm 2018',
  'Farm 2019','Farm 2026','Farm 2029','Farm 2032','Farm 2039','Farm 2050','Farm 2070','Farm 2071',
  'Farm 2072','Farm 2073','Farm 2074','Farm 2075','Farm 2076','Farm 2077','Farm 2078','Farm 2079',
  'Farm 2083','Farm 2084','Farm 2086','Farm 2091','Farm 2092','Farm 2093','Farm 2094','Farm 2095',
  'Farm 2096','Farm 2109','Farm 2118','Farm 2119','Farm 2145','Farm 2146','Farm 2170','Farm 2171',
  'Farm 2172','Farm 2173','Farm 2174','Farm 2175','Farm 2176','Farm 2177','Farm 2178','Farm 2179',
  'Farm 2180','Farm 2181','Farm 2182','Farm 2183','Farm 2238','Farm 2239','Farm 2276','Farm 2277',
  'Farm 2311','Farm 2312','Farm 2435','Farm 2807','Farm 2811','Farm 2901','Farm 2902','Farm 2903',
  'Farm 2904','Farm 2905','Farm 2906','Farm 2907','Farm 2908','Farm 2909','Farm 2910','Farm 9200',
  'Farm 9250','Farm 9300','Farm 9400','Farm 9550','Farm 9600','Farm 9700','Farm 9800','Farm 9975',
];

setup();
