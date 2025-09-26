const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function setupDatabase() {
  console.log('🚀 Configuration de l\'application de gestion scolaire\n');
  
  try {
    // Demander les informations de connexion MySQL
    console.log('📋 Configuration de la base de données MySQL:');
    const host = await question('Host (localhost): ') || 'localhost';
    const port = await question('Port (3306): ') || '3306';
    const user = await question('Utilisateur (root): ') || 'root';
    const password = await question('Mot de passe: ');
    const database = await question('Nom de la base de données (gestion_scolaire): ') || 'gestion_scolaire';
    
    console.log('\n🔄 Test de la connexion...');
    
    // Tester la connexion
    const connection = await mysql.createConnection({
      host: host,
      port: parseInt(port),
      user: user,
      password: password
    });
    
    console.log('✅ Connexion MySQL réussie!');
    
    // Créer la base de données si elle n'existe pas
    console.log('🔄 Création de la base de données...');
    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
    await connection.execute(`USE \`${database}\``);
    
    console.log('✅ Base de données créée/vérifiée!');
    
    // Créer les tables
    console.log('🔄 Création des tables...');
    
    const createTables = [
      // Table des années scolaires
      `CREATE TABLE IF NOT EXISTS school_years (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        is_active BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,
      
      // Table des classes
      `CREATE TABLE IF NOT EXISTS classes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL,
        level VARCHAR(20) NOT NULL,
        school_year_id INT NOT NULL,
        tuition_fee DECIMAL(10,2) DEFAULT 0,
        supplies_fee DECIMAL(10,2) DEFAULT 0,
        canteen_fee DECIMAL(10,2) DEFAULT 0,
        max_students INT DEFAULT 40,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (school_year_id) REFERENCES school_years(id) ON DELETE CASCADE,
        UNIQUE KEY unique_class_year (name, school_year_id)
      )`,
      
      // Table des élèves
      `CREATE TABLE IF NOT EXISTS students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        date_of_birth DATE,
        gender ENUM('M', 'F') NOT NULL,
        parent_name VARCHAR(200),
        parent_phone VARCHAR(20),
        parent_email VARCHAR(100),
        address TEXT,
        enrollment_date DATE NOT NULL,
        class_id INT NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE RESTRICT
      )`,
      
      // Table des paiements
      `CREATE TABLE IF NOT EXISTS payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        payment_type ENUM('tuition', 'supplies', 'canteen') NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        due_date DATE NOT NULL,
        paid_date DATE NULL,
        status ENUM('pending', 'paid', 'overdue') DEFAULT 'pending',
        payment_method ENUM('cash', 'check', 'transfer', 'other') NULL,
        reference VARCHAR(100) NULL,
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
      )`,
      
      // Table des transferts d'élèves
      `CREATE TABLE IF NOT EXISTS student_transfers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        from_class_id INT NOT NULL,
        to_class_id INT NOT NULL,
        transfer_date DATE NOT NULL,
        reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (from_class_id) REFERENCES classes(id) ON DELETE RESTRICT,
        FOREIGN KEY (to_class_id) REFERENCES classes(id) ON DELETE RESTRICT
      )`,
      
      // Table des enseignants
      `CREATE TABLE IF NOT EXISTS teachers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE,
        phone VARCHAR(20),
        subject VARCHAR(100),
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,
      
      // Table de liaison enseignants-classes
      `CREATE TABLE IF NOT EXISTS teacher_classes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        teacher_id INT NOT NULL,
        class_id INT NOT NULL,
        subject VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
        FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
        UNIQUE KEY unique_teacher_class_subject (teacher_id, class_id, subject)
      )`,
      
      // Table des notes
      `CREATE TABLE IF NOT EXISTS grades (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        teacher_id INT NOT NULL,
        subject VARCHAR(100) NOT NULL,
        grade DECIMAL(5,2) NOT NULL,
        max_grade DECIMAL(5,2) DEFAULT 20,
        exam_type ENUM('exam', 'test', 'homework', 'project') DEFAULT 'exam',
        exam_date DATE NOT NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT
      )`,
      
      // Table des sanctions/discipline
      `CREATE TABLE IF NOT EXISTS disciplinary_actions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        teacher_id INT NOT NULL,
        action_type ENUM('warning', 'detention', 'suspension', 'expulsion') NOT NULL,
        reason TEXT NOT NULL,
        action_date DATE NOT NULL,
        duration_days INT NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT
      )`
    ];
    
    for (const sql of createTables) {
      await connection.execute(sql);
    }
    
    console.log('✅ Tables créées avec succès!');
    
    // Insérer des données de test
    const insertTestData = await question('\nVoulez-vous insérer des données de test? (o/N): ');
    
    if (insertTestData.toLowerCase() === 'o' || insertTestData.toLowerCase() === 'oui') {
      console.log('🔄 Insertion des données de test...');
      
      // Année scolaire de test
      await connection.execute(`
        INSERT IGNORE INTO school_years (name, start_date, end_date, is_active) 
        VALUES ('2023-2024', '2023-09-01', '2024-08-31', TRUE)
      `);
      
      const [yearResult] = await connection.execute('SELECT id FROM school_years WHERE name = ?', ['2023-2024']);
      const schoolYearId = yearResult[0].id;
      
      // Classes de test
      await connection.execute(`
        INSERT IGNORE INTO classes (name, level, school_year_id, tuition_fee, supplies_fee, canteen_fee) 
        VALUES 
        ('6ème A', '6ème', ?, 1200.00, 150.00, 300.00),
        ('5ème A', '5ème', ?, 1300.00, 150.00, 300.00),
        ('4ème A', '4ème', ?, 1400.00, 150.00, 300.00),
        ('3ème A', '3ème', ?, 1500.00, 150.00, 300.00)
      `, [schoolYearId, schoolYearId, schoolYearId, schoolYearId]);
      
      // Enseignant de test
      await connection.execute(`
        INSERT IGNORE INTO teachers (first_name, last_name, subject, email, phone) 
        VALUES ('Jean', 'Dupont', 'Mathématiques', 'jean.dupont@ecole.fr', '01 23 45 67 89')
      `);
      
      console.log('✅ Données de test insérées!');
    }
    
    await connection.end();
    
    // Mettre à jour le fichier de configuration
    console.log('🔄 Mise à jour de la configuration...');
    
    const configPath = path.join(__dirname, '../config/database.json');
    const config = {
      development: {
        host: host,
        port: parseInt(port),
        user: user,
        password: password,
        database: database,
        charset: 'utf8mb4',
        timezone: '+00:00',
        acquireTimeout: 60000,
        timeout: 60000,
        reconnect: true,
        connectionLimit: 10
      },
      production: {
        host: host,
        port: parseInt(port),
        user: user,
        password: password,
        database: database,
        charset: 'utf8mb4',
        timezone: '+00:00',
        acquireTimeout: 60000,
        timeout: 60000,
        reconnect: true,
        connectionLimit: 10
      }
    };
    
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    
    console.log('✅ Configuration mise à jour!');
    
    console.log('\n🎉 Installation terminée avec succès!');
    console.log('\n📋 Prochaines étapes:');
    console.log('1. Lancez l\'application avec: npm start');
    console.log('2. Connectez-vous à l\'interface');
    console.log('3. Commencez à utiliser l\'application!');
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'installation:', error.message);
    process.exit(1);
  } finally {
    rl.close();
  }
}

// Lancer l'installation
setupDatabase();
