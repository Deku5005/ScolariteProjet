const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
  constructor() {
    this.db = null;
    this.dbPath = path.join(__dirname, '../../data/gestion_scolaire.db');
  }

  async connect() {
    try {
      // Créer le dossier data s'il n'existe pas
      const fs = require('fs');
      const dataDir = path.dirname(this.dbPath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      this.db = new sqlite3.Database(this.dbPath);
      console.log('Connexion SQLite établie');
      
      // Initialiser la base de données
      await this.initializeDatabase();
    } catch (error) {
      console.error('Erreur de connexion SQLite:', error);
      throw error;
    }
  }

  async initializeDatabase() {
    const queries = [
      // Table des années scolaires
      `CREATE TABLE IF NOT EXISTS school_years (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        is_active BOOLEAN DEFAULT FALSE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Table des classes
      `CREATE TABLE IF NOT EXISTS classes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        level TEXT NOT NULL,
        school_year_id INTEGER NOT NULL,
        tuition_fee REAL DEFAULT 0,
        supplies_fee REAL DEFAULT 0,
        canteen_fee REAL DEFAULT 0,
        max_students INTEGER DEFAULT 40,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (school_year_id) REFERENCES school_years(id) ON DELETE CASCADE,
        UNIQUE (name, school_year_id)
      )`,
      
      // Table des élèves
      `CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        date_of_birth DATE,
        gender TEXT CHECK(gender IN ('M', 'F')) NOT NULL,
        parent_name TEXT,
        parent_phone TEXT,
        parent_email TEXT,
        address TEXT,
        enrollment_date DATE NOT NULL,
        class_id INTEGER NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (class_id) REFERENCES classes(id)
      )`,
      
      // Table des paiements
      `CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        payment_type TEXT CHECK(payment_type IN ('tuition', 'supplies', 'canteen')) NOT NULL,
        amount REAL NOT NULL,
        due_date DATE NOT NULL,
        paid_date DATE NULL,
        status TEXT CHECK(status IN ('pending', 'paid', 'overdue')) DEFAULT 'pending',
        payment_method TEXT CHECK(payment_method IN ('cash', 'check', 'transfer', 'other')) NULL,
        reference TEXT NULL,
        notes TEXT NULL,
        is_additional BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
      )`,
      
      // Table des transactions de paiement (pour paiements partiels)
      `CREATE TABLE IF NOT EXISTS payment_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        payment_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        payment_method TEXT CHECK(payment_method IN ('cash', 'check', 'transfer', 'other')) NULL,
        paid_date DATE NOT NULL,
        reference TEXT NULL,
        notes TEXT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
      )`,
      
      // Table des transferts d'élèves
      `CREATE TABLE IF NOT EXISTS student_transfers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        from_class_id INTEGER NOT NULL,
        to_class_id INTEGER NOT NULL,
        transfer_date DATE NOT NULL,
        reason TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (from_class_id) REFERENCES classes(id),
        FOREIGN KEY (to_class_id) REFERENCES classes(id)
      )`,
      
      // Table des enseignants
      `CREATE TABLE IF NOT EXISTS teachers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT UNIQUE,
        phone TEXT,
        subject TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Table de liaison enseignants-classes
      `CREATE TABLE IF NOT EXISTS teacher_classes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        teacher_id INTEGER NOT NULL,
        class_id INTEGER NOT NULL,
        subject TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
        FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
        UNIQUE (teacher_id, class_id, subject)
      )`,
      
      // Table des notes
      `CREATE TABLE IF NOT EXISTS grades (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        teacher_id INTEGER NOT NULL,
        subject TEXT NOT NULL,
        grade REAL NOT NULL,
        max_grade REAL DEFAULT 20,
        exam_type TEXT CHECK(exam_type IN ('exam', 'test', 'homework', 'project')) DEFAULT 'exam',
        exam_date DATE NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (teacher_id) REFERENCES teachers(id)
      )`,
      
      // Table des sanctions/discipline
      `CREATE TABLE IF NOT EXISTS disciplinary_actions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        teacher_id INTEGER NOT NULL,
        action_type TEXT CHECK(action_type IN ('warning', 'detention', 'suspension', 'expulsion')) NOT NULL,
        reason TEXT NOT NULL,
        action_date DATE NOT NULL,
        duration_days INTEGER NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (teacher_id) REFERENCES teachers(id)
      )`,
      
      // Table des utilisateurs
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        role TEXT CHECK(role IN ('admin', 'teacher', 'secretary')) DEFAULT 'teacher',
        permissions TEXT DEFAULT 'read',
        is_active BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Table des emplois du temps
      `CREATE TABLE IF NOT EXISTS schedules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        class_id INTEGER NOT NULL,
        teacher_id INTEGER NOT NULL,
        subject TEXT NOT NULL,
        day_of_week INTEGER CHECK(day_of_week BETWEEN 1 AND 7) NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        room TEXT,
        school_year_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
        FOREIGN KEY (teacher_id) REFERENCES teachers(id),
        FOREIGN KEY (school_year_id) REFERENCES school_years(id)
      )`,
      
      // Table des bulletins
      `CREATE TABLE IF NOT EXISTS report_cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        school_year_id INTEGER NOT NULL,
        semester INTEGER CHECK(semester IN (1, 2)) NOT NULL,
        average REAL,
        rank INTEGER,
        comments TEXT,
        status TEXT CHECK(status IN ('draft', 'published')) DEFAULT 'draft',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
        FOREIGN KEY (school_year_id) REFERENCES school_years(id)
      )`
    ];

    for (const query of queries) {
      await this.runQuery(query);
    }
    // Migration douce: ajouter la colonne is_additional si absente
    try {
      await this.runQuery('ALTER TABLE payments ADD COLUMN is_additional BOOLEAN DEFAULT 0');
    } catch (e) {
      // Ignorer l'erreur si la colonne existe déjà
    }
    
    // Créer l'utilisateur admin par défaut
    await this.createDefaultAdmin();
    
    console.log('Base de données initialisée avec succès');
  }

  async createDefaultAdmin() {
    try {
      // Vérifier si l'admin existe déjà
      const existingAdmin = await this.query('SELECT id FROM users WHERE role = ?', ['admin']);
      
      if (existingAdmin.length === 0) {
        const bcrypt = require('bcryptjs');
        const hashedPassword = bcrypt.hashSync('admin123', 10);
        
        await this.runQuery(
          'INSERT INTO users (email, password, first_name, last_name, role, permissions) VALUES (?, ?, ?, ?, ?, ?)',
          ['admin@ecole.fr', hashedPassword, 'Admin', 'Système', 'admin', 'all']
        );
        
        console.log('Utilisateur admin créé avec succès (email: admin@ecole.fr, mot de passe: admin123)');
      }
    } catch (error) {
      console.error('Erreur lors de la création de l\'utilisateur admin:', error);
    }
  }

  async query(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          console.error('Erreur de requête SQL:', err);
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  async runQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          console.error('Erreur de requête SQL:', err);
          reject(err);
        } else {
          resolve({ lastID: this.lastID, changes: this.changes });
        }
      });
    });
  }

  async transaction(queries) {
    return new Promise((resolve, reject) => {
      this.db.serialize(() => {
        this.db.run('BEGIN TRANSACTION');
        
        let completed = 0;
        const results = [];
        
        queries.forEach((queryObj, index) => {
          const { sql, params } = queryObj;
          this.db.run(sql, params || [], function(err) {
            if (err) {
              this.db.run('ROLLBACK');
              reject(err);
              return;
            }
            
            results[index] = { lastID: this.lastID, changes: this.changes };
            completed++;
            
            if (completed === queries.length) {
              this.db.run('COMMIT', (err) => {
                if (err) {
                  reject(err);
                } else {
                  resolve(results);
                }
              });
            }
          });
        });
      });
    });
  }

  // Méthodes pour les années scolaires
  async createSchoolYear(yearData) {
    const { name, start_date, end_date, is_active } = yearData;
    
    // Désactiver toutes les autres années si celle-ci est active
    if (is_active) {
      await this.runQuery('UPDATE school_years SET is_active = FALSE');
    }
    
    const result = await this.runQuery(
      'INSERT INTO school_years (name, start_date, end_date, is_active) VALUES (?, ?, ?, ?)',
      [name, start_date, end_date, is_active]
    );
    
    return result.lastID;
  }

  async getSchoolYears() {
    return await this.query('SELECT * FROM school_years ORDER BY start_date DESC');
  }

  // Méthodes pour les classes
  async createClass(classData) {
    const { name, level, school_year_id, tuition_fee, supplies_fee, canteen_fee, max_students } = classData;
    
    const result = await this.runQuery(
      'INSERT INTO classes (name, level, school_year_id, tuition_fee, supplies_fee, canteen_fee, max_students) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, level, school_year_id, tuition_fee || 0, supplies_fee || 0, canteen_fee || 0, max_students || 40]
    );
    
    return result.lastID;
  }

  async getClasses(schoolYearId) {
    return await this.query(
      `SELECT c.*, sy.name as school_year_name, 
              COUNT(s.id) as student_count
       FROM classes c 
       JOIN school_years sy ON c.school_year_id = sy.id 
       LEFT JOIN students s ON s.class_id = c.id AND s.is_active = TRUE
       WHERE c.school_year_id = ? 
       GROUP BY c.id
       ORDER BY c.level, c.name`,
      [schoolYearId]
    );
  }

  // Méthodes pour les élèves
  async createStudent(studentData) {
    const { first_name, last_name, date_of_birth, gender, parent_name, parent_phone, parent_email, address, enrollment_date, class_id } = studentData;
    
    const result = await this.runQuery(
      'INSERT INTO students (first_name, last_name, date_of_birth, gender, parent_name, parent_phone, parent_email, address, enrollment_date, class_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [first_name, last_name, date_of_birth, gender, parent_name, parent_phone, parent_email, address, enrollment_date, class_id]
    );
    
    return result.lastID;
  }

  async getStudents(classId) {
    return await this.query(
      'SELECT s.*, c.name as class_name, c.level FROM students s JOIN classes c ON s.class_id = c.id WHERE s.class_id = ? AND s.is_active = TRUE ORDER BY s.last_name, s.first_name',
      [classId]
    );
  }

  // Méthodes pour les paiements
  async createPayment(paymentData) {
    const { student_id, payment_type, amount, due_date, paid_date, status, payment_method, reference, notes, is_additional } = paymentData;
    
    const result = await this.runQuery(
      'INSERT INTO payments (student_id, payment_type, amount, due_date, paid_date, status, payment_method, reference, notes, is_additional) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [student_id, payment_type, amount, due_date, paid_date, status, payment_method, reference, notes, is_additional ? 1 : 0]
    );
    
    return result.lastID;
  }

  async getPayments(studentId) {
    return await this.query(
      'SELECT * FROM payments WHERE student_id = ? ORDER BY due_date DESC',
      [studentId]
    );
  }

  // Enregistrer une transaction (paiement partiel) et mettre à jour le statut du paiement
  async createPaymentTransaction(transactionData) {
    const { payment_id, amount, payment_method, paid_date, reference, notes } = transactionData;
    // Insérer la transaction et recalculer le statut du paiement parent
    const queries = [
      {
        sql: 'INSERT INTO payment_transactions (payment_id, amount, payment_method, paid_date, reference, notes) VALUES (?, ?, ?, ?, ?, ?)',
        params: [payment_id, amount, payment_method || null, paid_date, reference || null, notes || null]
      }
    ];

    // Recalcul du total payé et mise à jour du statut/paid_date
    // NOTE: SQLite ne supporte pas RETURNING dans tous les environnements, on fait une 2ème passe après transaction
    await this.transaction(queries);

    // Somme des transactions
    const [payment] = await this.query('SELECT amount FROM payments WHERE id = ?', [payment_id]);
    const totalRow = await this.query('SELECT COALESCE(SUM(amount), 0) as total_paid FROM payment_transactions WHERE payment_id = ?', [payment_id]);
    const totalPaid = Number(totalRow[0]?.total_paid || 0);
    const isFullyPaid = totalPaid + 1e-9 >= Number(payment.amount);
    const newStatus = isFullyPaid ? 'paid' : 'pending';
    const newPaidDate = isFullyPaid ? (paid_date || new Date().toISOString().slice(0,10)) : null;

    await this.runQuery(
      'UPDATE payments SET status = ?, paid_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStatus, newPaidDate, payment_id]
    );

    return { success: true };
  }

  async getPaymentTransactions(paymentId) {
    return await this.query(
      'SELECT * FROM payment_transactions WHERE payment_id = ? ORDER BY paid_date DESC, id DESC',
      [paymentId]
    );
  }

  // Méthodes pour les transferts
  async transferStudent(transferData) {
    const { student_id, to_class_id, transfer_date, reason } = transferData;
    
    // Récupérer la classe actuelle de l'élève
    const [currentClass] = await this.query('SELECT class_id FROM students WHERE id = ?', [student_id]);
    
    const queries = [
      {
        sql: 'INSERT INTO student_transfers (student_id, from_class_id, to_class_id, transfer_date, reason) VALUES (?, ?, ?, ?, ?)',
        params: [student_id, currentClass[0].class_id, to_class_id, transfer_date, reason]
      },
      {
        sql: 'UPDATE students SET class_id = ? WHERE id = ?',
        params: [to_class_id, student_id]
      }
    ];
    
    return await this.transaction(queries);
  }

  async transferClass(transferData) {
    const { from_class_id, to_class_id, transfer_date, reason, student_ids = [] } = transferData;
    
    // Récupérer tous les élèves de la classe source
    const students = student_ids.length > 0 
      ? await this.query('SELECT id FROM students WHERE id IN (?) AND class_id = ?', [student_ids, from_class_id])
      : await this.query('SELECT id FROM students WHERE class_id = ?', [from_class_id]);
    
    const queries = [];
    
    for (const student of students) {
      queries.push({
        sql: 'INSERT INTO student_transfers (student_id, from_class_id, to_class_id, transfer_date, reason) VALUES (?, ?, ?, ?, ?)',
        params: [student.id, from_class_id, to_class_id, transfer_date, reason]
      });
      queries.push({
        sql: 'UPDATE students SET class_id = ? WHERE id = ?',
        params: [to_class_id, student.id]
      });
    }
    
    return await this.transaction(queries);
  }

  // Méthodes pour les statistiques du tableau de bord
  async getDashboardStats(schoolYearId) {
    const stats = {};
    
    // Nombre d'élèves par classe
    stats.studentsByClass = await this.query(
      `SELECT c.name, c.level, COUNT(s.id) as student_count 
       FROM classes c 
       LEFT JOIN students s ON c.id = s.class_id AND s.is_active = TRUE 
       WHERE c.school_year_id = ? 
       GROUP BY c.id, c.name, c.level 
       ORDER BY c.level, c.name`,
      [schoolYearId]
    );
    
    // Statistiques des paiements
    stats.paymentStats = await this.query(
      `SELECT 
         COUNT(*) as total_payments,
         SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as paid_count,
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
         SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) as overdue_count,
         SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as total_paid_amount,
         SUM(amount) as total_amount
       FROM payments p 
       JOIN students s ON p.student_id = s.id 
       JOIN classes c ON s.class_id = c.id 
       WHERE c.school_year_id = ?`,
      [schoolYearId]
    );
    
    return stats;
  }

  // Méthodes d'authentification
  async login(email, password) {
    try {
      const users = await this.query('SELECT * FROM users WHERE email = ? AND is_active = TRUE', [email]);
      
      if (users.length === 0) {
        return { success: false, message: 'Utilisateur non trouvé' };
      }
      
      const user = users[0];
      const bcrypt = require('bcryptjs');
      const isValidPassword = bcrypt.compareSync(password, user.password);
      
      if (!isValidPassword) {
        return { success: false, message: 'Mot de passe incorrect' };
      }
      
      // Générer un token simple (dans une vraie app, utilisez JWT)
      const token = Buffer.from(`${user.email}:${Date.now()}`).toString('base64');
      
      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          role: user.role,
          permissions: user.permissions
        },
        token: token
      };
    } catch (error) {
      console.error('Erreur lors de la connexion:', error);
      throw error;
    }
  }

  async verifyToken(token) {
    try {
      const decoded = Buffer.from(token, 'base64').toString('ascii');
      const [email] = decoded.split(':');
      
      const users = await this.query('SELECT * FROM users WHERE email = ? AND is_active = TRUE', [email]);
      
      if (users.length === 0) {
        return null;
      }
      
      const user = users[0];
      return {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        permissions: user.permissions
      };
    } catch (error) {
      console.error('Erreur lors de la vérification du token:', error);
      return null;
    }
  }

  async changePassword(currentPassword, newPassword) {
    try {
      const bcrypt = require('bcryptjs');
      const hashedNewPassword = bcrypt.hashSync(newPassword, 10);
      
      // Pour simplifier, on met à jour le mot de passe de l'utilisateur admin
      await this.runQuery(
        'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE role = ?',
        [hashedNewPassword, 'admin']
      );
      
      return { success: true };
    } catch (error) {
      console.error('Erreur lors du changement de mot de passe:', error);
      throw error;
    }
  }

  async createUser(userData) {
    try {
      const bcrypt = require('bcryptjs');
      const hashedPassword = bcrypt.hashSync(userData.password, 10);
      
      const result = await this.runQuery(
        'INSERT INTO users (email, password, first_name, last_name, role, permissions) VALUES (?, ?, ?, ?, ?, ?)',
        [userData.email, hashedPassword, userData.first_name, userData.last_name, userData.role, userData.permissions]
      );
      
      return { success: true, userId: result.lastID };
    } catch (error) {
      console.error('Erreur lors de la création de l\'utilisateur:', error);
      throw error;
    }
  }

  async updateUser(userId, userData) {
    try {
      const updates = [];
      const params = [];
      
      if (userData.email) {
        updates.push('email = ?');
        params.push(userData.email);
      }
      if (userData.first_name) {
        updates.push('first_name = ?');
        params.push(userData.first_name);
      }
      if (userData.last_name) {
        updates.push('last_name = ?');
        params.push(userData.last_name);
      }
      if (userData.role) {
        updates.push('role = ?');
        params.push(userData.role);
      }
      if (userData.permissions) {
        updates.push('permissions = ?');
        params.push(userData.permissions);
      }
      if (userData.password) {
        const bcrypt = require('bcryptjs');
        const hashedPassword = bcrypt.hashSync(userData.password, 10);
        updates.push('password = ?');
        params.push(hashedPassword);
      }
      
      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(userId);
      
      await this.runQuery(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
      
      return { success: true };
    } catch (error) {
      console.error('Erreur lors de la mise à jour de l\'utilisateur:', error);
      throw error;
    }
  }

  async deleteUser(userId) {
    try {
      await this.runQuery('UPDATE users SET is_active = FALSE WHERE id = ?', [userId]);
      return { success: true };
    } catch (error) {
      console.error('Erreur lors de la suppression de l\'utilisateur:', error);
      throw error;
    }
  }

  async getUsers() {
    try {
      return await this.query('SELECT id, email, first_name, last_name, role, permissions, is_active, created_at FROM users ORDER BY created_at DESC');
    } catch (error) {
      console.error('Erreur lors de la récupération des utilisateurs:', error);
      throw error;
    }
  }

  // Méthodes pour les emplois du temps
  async createSchedule(scheduleData) {
    try {
      const result = await this.runQuery(`
        INSERT INTO schedules (class_id, teacher_id, subject, day_of_week, start_time, end_time, room, school_year_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        scheduleData.class_id,
        scheduleData.teacher_id,
        scheduleData.subject,
        scheduleData.day_of_week,
        scheduleData.start_time,
        scheduleData.end_time,
        scheduleData.room,
        scheduleData.school_year_id
      ]);
      
      return { success: true, scheduleId: result.lastID };
    } catch (error) {
      console.error('Erreur lors de la création de l\'emploi du temps:', error);
      throw error;
    }
  }

  async getSchedules(schoolYearId) {
    try {
      return await this.query(`
        SELECT s.*, c.name as class_name, c.level, t.first_name, t.last_name
        FROM schedules s
        JOIN classes c ON s.class_id = c.id
        JOIN teachers t ON s.teacher_id = t.id
        WHERE s.school_year_id = ?
        ORDER BY s.day_of_week, s.start_time
      `, [schoolYearId]);
    } catch (error) {
      console.error('Erreur lors de la récupération des emplois du temps:', error);
      throw error;
    }
  }

  async updateSchedule(scheduleId, scheduleData) {
    try {
      await this.runQuery(`
        UPDATE schedules 
        SET class_id = ?, teacher_id = ?, subject = ?, day_of_week = ?, 
            start_time = ?, end_time = ?, room = ?
        WHERE id = ?
      `, [
        scheduleData.class_id,
        scheduleData.teacher_id,
        scheduleData.subject,
        scheduleData.day_of_week,
        scheduleData.start_time,
        scheduleData.end_time,
        scheduleData.room,
        scheduleId
      ]);
      
      return { success: true };
    } catch (error) {
      console.error('Erreur lors de la mise à jour de l\'emploi du temps:', error);
      throw error;
    }
  }

  async deleteSchedule(scheduleId) {
    try {
      await this.runQuery('DELETE FROM schedules WHERE id = ?', [scheduleId]);
      return { success: true };
    } catch (error) {
      console.error('Erreur lors de la suppression de l\'emploi du temps:', error);
      throw error;
    }
  }

  // Méthodes pour les bulletins
  async createReportCard(reportCardData) {
    try {
      const result = await this.runQuery(`
        INSERT INTO report_cards (student_id, school_year_id, semester, average, rank, comments, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        reportCardData.student_id,
        reportCardData.school_year_id,
        reportCardData.semester,
        reportCardData.average,
        reportCardData.rank,
        reportCardData.comments,
        reportCardData.status || 'draft'
      ]);
      
      return { success: true, reportCardId: result.lastID };
    } catch (error) {
      console.error('Erreur lors de la création du bulletin:', error);
      throw error;
    }
  }

  async getReportCards(schoolYearId, semester) {
    try {
      return await this.query(`
        SELECT rc.*, s.first_name, s.last_name, c.name as class_name, c.level
        FROM report_cards rc
        JOIN students s ON rc.student_id = s.id
        JOIN classes c ON s.class_id = c.id
        WHERE rc.school_year_id = ? AND rc.semester = ?
        ORDER BY c.level, c.name, s.last_name, s.first_name
      `, [schoolYearId, semester]);
    } catch (error) {
      console.error('Erreur lors de la récupération des bulletins:', error);
      throw error;
    }
  }

  async updateReportCard(reportCardId, reportCardData) {
    try {
      await this.runQuery(`
        UPDATE report_cards 
        SET average = ?, rank = ?, comments = ?, status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        reportCardData.average,
        reportCardData.rank,
        reportCardData.comments,
        reportCardData.status,
        reportCardId
      ]);
      
      return { success: true };
    } catch (error) {
      console.error('Erreur lors de la mise à jour du bulletin:', error);
      throw error;
    }
  }

  async publishReportCard(reportCardId) {
    try {
      await this.runQuery(
        'UPDATE report_cards SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['published', reportCardId]
      );
      
      return { success: true };
    } catch (error) {
      console.error('Erreur lors de la publication du bulletin:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.db) {
      return new Promise((resolve) => {
        this.db.close((err) => {
          if (err) {
            console.error('Erreur lors de la fermeture de la base de données:', err);
          } else {
            console.log('Connexion SQLite fermée');
          }
          resolve();
        });
      });
    }
  }
}

module.exports = Database;
