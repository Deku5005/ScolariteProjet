// Classe pour gérer les appels API vers le processus principal
class API {
  static async query(sql, params = []) {
    try {
      return await window.electronAPI.query(sql, params);
    } catch (error) {
      console.error('Erreur de requête SQL:', error);
      throw error;
    }
  }

  static async transaction(queries) {
    try {
      return await window.electronAPI.transaction(queries);
    } catch (error) {
      console.error('Erreur de transaction:', error);
      throw error;
    }
  }

  // Méthodes pour les années scolaires
  static async createSchoolYear(yearData) {
    return await window.electronAPI.createSchoolYear(yearData);
  }

  static async getSchoolYears() {
    return await window.electronAPI.getSchoolYears();
  }

  // Méthodes pour les classes
  static async createClass(classData) {
    return await window.electronAPI.createClass(classData);
  }

  static async getClasses(schoolYearId) {
    return await window.electronAPI.getClasses(schoolYearId);
  }

  // Méthodes pour les élèves
  static async createStudent(studentData) {
    return await window.electronAPI.createStudent(studentData);
  }

  static async getStudents(classId) {
    return await window.electronAPI.getStudents(classId);
  }

  // Méthodes pour les paiements
  static async createPayment(paymentData) {
    return await window.electronAPI.createPayment(paymentData);
  }

  static async getPayments(studentId) {
    return await window.electronAPI.getPayments(studentId);
  }

  static async createPaymentTransaction(transactionData) {
    return await window.electronAPI.invoke('create-payment-transaction', transactionData);
  }

  static async getPaymentTransactions(paymentId) {
    return await window.electronAPI.invoke('get-payment-transactions', paymentId);
  }

  // Méthodes pour les transferts
  static async transferStudent(transferData) {
    return await window.electronAPI.transferStudent(transferData);
  }

  static async transferClass(transferData) {
    return await window.electronAPI.transferClass(transferData);
  }

  // Méthodes pour les statistiques
  static async getDashboardStats(schoolYearId) {
    return await window.electronAPI.getDashboardStats(schoolYearId);
  }

  // Méthodes d'authentification
  static async login(email, password) {
    return await window.electronAPI.invoke('auth-login', { email, password });
  }

  static async logout() {
    return await window.electronAPI.invoke('auth-logout');
  }

  static async verifyToken(token) {
    return await window.electronAPI.invoke('auth-verify-token', token);
  }

  static async changePassword(currentPassword, newPassword) {
    return await window.electronAPI.invoke('auth-change-password', { currentPassword, newPassword });
  }

  // Méthodes de gestion des utilisateurs (admin uniquement)
  static async createUser(userData) {
    return await window.electronAPI.invoke('auth-create-user', userData);
  }

  static async updateUser(userId, userData) {
    return await window.electronAPI.invoke('auth-update-user', { userId, userData });
  }

  static async deleteUser(userId) {
    return await window.electronAPI.invoke('auth-delete-user', userId);
  }

  static async getUsers() {
    return await window.electronAPI.invoke('auth-get-users');
  }

  // Méthodes pour les emplois du temps
  static async createSchedule(scheduleData) {
    return await window.electronAPI.createSchedule(scheduleData);
  }

  static async getSchedules(schoolYearId) {
    return await window.electronAPI.getSchedules(schoolYearId);
  }

  static async updateSchedule(scheduleId, scheduleData) {
    return await window.electronAPI.updateSchedule(scheduleId, scheduleData);
  }

  static async deleteSchedule(scheduleId) {
    return await window.electronAPI.deleteSchedule(scheduleId);
  }

  // Méthodes pour les bulletins
  static async createReportCard(reportCardData) {
    return await window.electronAPI.createReportCard(reportCardData);
  }

  static async getReportCards(schoolYearId, semester) {
    return await window.electronAPI.getReportCards(schoolYearId, semester);
  }

  static async updateReportCard(reportCardId, reportCardData) {
    return await window.electronAPI.updateReportCard(reportCardId, reportCardData);
  }

  static async publishReportCard(reportCardId) {
    return await window.electronAPI.publishReportCard(reportCardId);
  }

  // Méthodes personnalisées pour des requêtes complexes
  static async getStudentsWithPayments(classId) {
    const sql = `
      SELECT s.*, c.name as class_name, c.level,
             COUNT(p.id) as total_payments,
             SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END) as paid_amount,
             SUM(p.amount) as total_amount
      FROM students s
      JOIN classes c ON s.class_id = c.id
      LEFT JOIN payments p ON s.id = p.student_id
      WHERE s.class_id = ? AND s.is_active = TRUE
      GROUP BY s.id
      ORDER BY s.last_name, s.first_name
    `;
    return await this.query(sql, [classId]);
  }

  static async getOverduePayments(schoolYearId) {
    const sql = `
      SELECT p.*, s.first_name, s.last_name, c.name as class_name
      FROM payments p
      JOIN students s ON p.student_id = s.id
      JOIN classes c ON s.class_id = c.id
      WHERE c.school_year_id = ? 
        AND p.status != 'paid' 
        AND p.due_date < CURDATE()
      ORDER BY p.due_date ASC
    `;
    return await this.query(sql, [schoolYearId]);
  }

  static async getPaymentSummary(classId) {
    const sql = `
      SELECT 
        payment_type,
        COUNT(*) as total_count,
        SUM(amount) as total_amount,
        SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as paid_amount,
        SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pending_amount,
        SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END) as overdue_amount
      FROM payments p
      JOIN students s ON p.student_id = s.id
      WHERE s.class_id = ?
      GROUP BY payment_type
    `;
    return await this.query(sql, [classId]);
  }

  static async getStudentHistory(studentId) {
    const sql = `
      SELECT 
        'class' as type,
        c.name as description,
        c.level,
        sy.name as school_year,
        s.enrollment_date as date
      FROM students s
      JOIN classes c ON s.class_id = c.id
      JOIN school_years sy ON c.school_year_id = sy.id
      WHERE s.id = ?
      
      UNION ALL
      
      SELECT 
        'transfer' as type,
        CONCAT('Transfert vers ', c.name) as description,
        c.level,
        sy.name as school_year,
        st.transfer_date as date
      FROM student_transfers st
      JOIN classes c ON st.to_class_id = c.id
      JOIN school_years sy ON c.school_year_id = sy.id
      WHERE st.student_id = ?
      
      ORDER BY date DESC
    `;
    return await this.query(sql, [studentId, studentId]);
  }

  static async searchStudents(query, schoolYearId) {
    const sql = `
      SELECT s.*, c.name as class_name, c.level
      FROM students s
      JOIN classes c ON s.class_id = c.id
      WHERE c.school_year_id = ? 
        AND s.is_active = TRUE
        AND (
          s.first_name LIKE ? OR 
          s.last_name LIKE ? OR 
          s.parent_name LIKE ? OR
          s.parent_phone LIKE ?
        )
      ORDER BY s.last_name, s.first_name
      LIMIT 50
    `;
    const searchTerm = `%${query}%`;
    return await this.query(sql, [schoolYearId, searchTerm, searchTerm, searchTerm, searchTerm]);
  }

  static async bulkCreatePayments(paymentsData) {
    const queries = paymentsData.map(payment => ({
      sql: 'INSERT INTO payments (student_id, payment_type, amount, due_date, status, notes) VALUES (?, ?, ?, ?, ?, ?)',
      params: [
        payment.student_id,
        payment.payment_type,
        payment.amount,
        payment.due_date,
        payment.status || 'pending',
        payment.notes || ''
      ]
    }));
    
    return await this.transaction(queries);
  }

  static async updatePaymentStatus(paymentId, status, paymentMethod = null, paidDate = null) {
    const sql = `
      UPDATE payments 
      SET status = ?, 
          payment_method = ?, 
          paid_date = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    return await this.query(sql, [status, paymentMethod, paidDate, paymentId]);
  }

  static async getClassStatistics(classId) {
    const sql = `
      SELECT 
        c.name,
        c.level,
        COUNT(s.id) as student_count,
        COUNT(p.id) as total_payments,
        SUM(p.amount) as total_amount,
        SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END) as paid_amount,
        SUM(CASE WHEN p.status = 'pending' THEN p.amount ELSE 0 END) as pending_amount,
        SUM(CASE WHEN p.status = 'overdue' THEN p.amount ELSE 0 END) as overdue_amount
      FROM classes c
      LEFT JOIN students s ON c.id = s.class_id AND s.is_active = TRUE
      LEFT JOIN payments p ON s.id = p.student_id
      WHERE c.id = ?
      GROUP BY c.id
    `;
    const result = await this.query(sql, [classId]);
    return result[0] || null;
  }

  static async deleteStudent(studentId) {
    // D'abord, on désactive l'élève au lieu de le supprimer
    const sql = 'UPDATE students SET is_active = FALSE WHERE id = ?';
    return await this.query(sql, [studentId]);
  }

  static async deleteClass(classId) {
    // Vérifier s'il y a des élèves dans cette classe
    const students = await this.query('SELECT COUNT(*) as count FROM students WHERE class_id = ? AND is_active = TRUE', [classId]);
    
    if (students[0].count > 0) {
      throw new Error('Impossible de supprimer une classe contenant des élèves actifs');
    }
    
    const sql = 'DELETE FROM classes WHERE id = ?';
    return await this.query(sql, [classId]);
  }

  static async deleteSchoolYear(yearId) {
    // Vérifier s'il y a des classes dans cette année
    const classes = await this.query('SELECT COUNT(*) as count FROM classes WHERE school_year_id = ?', [yearId]);
    
    if (classes[0].count > 0) {
      throw new Error('Impossible de supprimer une année scolaire contenant des classes');
    }
    
    const sql = 'DELETE FROM school_years WHERE id = ?';
    return await this.query(sql, [yearId]);
  }
}

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = API;
} else {
  window.API = API;
}
