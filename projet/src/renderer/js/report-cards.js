// Gestionnaire des bulletins
class ReportCardManager {
  constructor() {
    this.currentSchoolYear = null;
    this.currentSemester = 1;
    this.reportCards = [];
  }

  init() {
    this.setupEventListeners();
  }

  setupEventListeners() {
    // Événements pour les boutons
    document.addEventListener('click', (e) => {
      if (e.target.matches('[data-action="generate-report-card"]')) {
        const studentId = e.target.dataset.studentId;
        this.generateReportCard(studentId);
      } else if (e.target.matches('[data-action="view-report-card"]')) {
        const reportCardId = e.target.dataset.reportCardId;
        this.viewReportCard(reportCardId);
      } else if (e.target.matches('[data-action="publish-report-card"]')) {
        const reportCardId = e.target.dataset.reportCardId;
        this.publishReportCard(reportCardId);
      } else if (e.target.matches('[data-action="change-semester"]')) {
        const semester = e.target.dataset.semester;
        this.changeSemester(semester);
      }
    });
  }

  async loadData(schoolYearId) {
    this.currentSchoolYear = schoolYearId;
    try {
      this.reportCards = await API.query(`
        SELECT rc.*, s.first_name, s.last_name, c.name as class_name, c.level
        FROM report_cards rc
        JOIN students s ON rc.student_id = s.id
        JOIN classes c ON s.class_id = c.id
        WHERE rc.school_year_id = ? AND rc.semester = ?
        ORDER BY c.level, c.name, s.last_name, s.first_name
      `, [schoolYearId, this.currentSemester]);

      this.renderReportCards();
    } catch (error) {
      console.error('Erreur lors du chargement des bulletins:', error);
      navigationManager.showError('Impossible de charger les bulletins');
    }
  }

  renderReportCards() {
    const container = document.getElementById('report-cards-content');
    if (!container) return;

    let html = `
      <div class="report-cards-header">
        <h3>Bulletins - Semestre ${this.currentSemester}</h3>
        <div class="semester-selector">
          <button class="btn ${this.currentSemester === 1 ? 'btn-primary' : 'btn-outline-primary'}" 
                  data-action="change-semester" data-semester="1">
            Semestre 1
          </button>
          <button class="btn ${this.currentSemester === 2 ? 'btn-primary' : 'btn-outline-primary'}" 
                  data-action="change-semester" data-semester="2">
            Semestre 2
          </button>
        </div>
      </div>
      
      <div class="report-cards-grid">
        ${this.reportCards.map(rc => `
          <div class="report-card-item ${rc.status}">
            <div class="report-card-header">
              <h4>${rc.first_name} ${rc.last_name}</h4>
              <span class="class-badge">${rc.level} - ${rc.class_name}</span>
            </div>
            
            <div class="report-card-content">
              ${rc.average ? `
                <div class="average-section">
                  <div class="average-label">Moyenne générale</div>
                  <div class="average-value ${this.getAverageClass(rc.average)}">${rc.average.toFixed(2)}/20</div>
                </div>
              ` : ''}
              
              ${rc.rank ? `
                <div class="rank-section">
                  <div class="rank-label">Rang</div>
                  <div class="rank-value">${rc.rank}/${await this.getClassSize(rc.student_id)}</div>
                </div>
              ` : ''}
              
              <div class="status-section">
                <span class="status-badge ${rc.status}">${rc.status === 'published' ? 'Publié' : 'Brouillon'}</span>
              </div>
            </div>
            
            <div class="report-card-actions">
              <button class="btn btn-sm btn-outline-primary" data-action="view-report-card" data-report-card-id="${rc.id}">
                <i class="fas fa-eye"></i> Voir
              </button>
              ${rc.status === 'draft' ? `
                <button class="btn btn-sm btn-success" data-action="publish-report-card" data-report-card-id="${rc.id}">
                  <i class="fas fa-publish"></i> Publier
                </button>
              ` : ''}
            </div>
          </div>
        `).join('')}
      </div>
      
      ${this.reportCards.length === 0 ? `
        <div class="empty-state">
          <i class="fas fa-file-alt"></i>
          <h4>Aucun bulletin pour ce semestre</h4>
          <p>Les bulletins seront générés automatiquement à partir des notes des élèves.</p>
        </div>
      ` : ''}
    `;

    container.innerHTML = html;
  }

  getAverageClass(average) {
    if (average >= 16) return 'excellent';
    if (average >= 14) return 'good';
    if (average >= 12) return 'average';
    if (average >= 10) return 'below-average';
    return 'poor';
  }

  async getClassSize(studentId) {
    try {
      const result = await API.query(`
        SELECT COUNT(*) as count
        FROM students s
        JOIN classes c ON s.class_id = c.id
        WHERE s.class_id = (SELECT class_id FROM students WHERE id = ?)
      `, [studentId]);
      return result[0].count;
    } catch (error) {
      return 0;
    }
  }

  async changeSemester(semester) {
    this.currentSemester = parseInt(semester);
    await this.loadData(this.currentSchoolYear);
  }

  async generateReportCard(studentId) {
    try {
      // Récupérer les notes de l'élève
      const grades = await API.query(`
        SELECT g.*, t.first_name as teacher_first_name, t.last_name as teacher_last_name
        FROM grades g
        JOIN teachers t ON g.teacher_id = t.id
        WHERE g.student_id = ?
        ORDER BY g.subject, g.exam_date
      `, [studentId]);

      if (grades.length === 0) {
        navigationManager.showError('Aucune note trouvée pour cet élève');
        return;
      }

      // Calculer les moyennes par matière
      const subjectAverages = this.calculateSubjectAverages(grades);
      
      // Calculer la moyenne générale
      const generalAverage = this.calculateGeneralAverage(subjectAverages);
      
      // Déterminer le rang
      const rank = await this.calculateRank(studentId, generalAverage);

      // Créer ou mettre à jour le bulletin
      await API.runQuery(`
        INSERT OR REPLACE INTO report_cards (student_id, school_year_id, semester, average, rank, status)
        VALUES (?, ?, ?, ?, ?, 'draft')
      `, [studentId, this.currentSchoolYear, this.currentSemester, generalAverage, rank]);

      await this.loadData(this.currentSchoolYear);
      navigationManager.showSuccess('Bulletin généré avec succès');
    } catch (error) {
      console.error('Erreur lors de la génération du bulletin:', error);
      navigationManager.showError('Erreur lors de la génération du bulletin');
    }
  }

  calculateSubjectAverages(grades) {
    const subjectGroups = {};
    
    grades.forEach(grade => {
      if (!subjectGroups[grade.subject]) {
        subjectGroups[grade.subject] = [];
      }
      subjectGroups[grade.subject].push(grade.grade);
    });

    const averages = {};
    Object.keys(subjectGroups).forEach(subject => {
      const grades = subjectGroups[subject];
      averages[subject] = grades.reduce((sum, grade) => sum + grade, 0) / grades.length;
    });

    return averages;
  }

  calculateGeneralAverage(subjectAverages) {
    const subjects = Object.keys(subjectAverages);
    if (subjects.length === 0) return 0;
    
    const total = subjects.reduce((sum, subject) => sum + subjectAverages[subject], 0);
    return total / subjects.length;
  }

  async calculateRank(studentId, average) {
    try {
      const result = await API.query(`
        SELECT s.id, AVG(g.grade) as student_average
        FROM students s
        JOIN classes c ON s.class_id = c.id
        LEFT JOIN grades g ON s.id = g.student_id
        WHERE s.class_id = (SELECT class_id FROM students WHERE id = ?)
        GROUP BY s.id
        ORDER BY student_average DESC
      `, [studentId]);

      const rank = result.findIndex(student => student.id === studentId) + 1;
      return rank;
    } catch (error) {
      return 1;
    }
  }

  async viewReportCard(reportCardId) {
    try {
      const reportCard = await API.query(`
        SELECT rc.*, s.first_name, s.last_name, c.name as class_name, c.level
        FROM report_cards rc
        JOIN students s ON rc.student_id = s.id
        JOIN classes c ON s.class_id = c.id
        WHERE rc.id = ?
      `, [reportCardId]);

      if (reportCard.length === 0) {
        navigationManager.showError('Bulletin introuvable');
        return;
      }

      const rc = reportCard[0];

      // Récupérer les notes détaillées
      const grades = await API.query(`
        SELECT g.*, t.first_name as teacher_first_name, t.last_name as teacher_last_name
        FROM grades g
        JOIN teachers t ON g.teacher_id = t.id
        WHERE g.student_id = ?
        ORDER BY g.subject, g.exam_date
      `, [rc.student_id]);

      const subjectAverages = this.calculateSubjectAverages(grades);

      const modal = new Modal(`Bulletin - ${rc.first_name} ${rc.last_name}`, `
        <div class="report-card-detail">
          <div class="report-card-info">
            <div class="student-info">
              <h4>${rc.first_name} ${rc.last_name}</h4>
              <p>${rc.level} - ${rc.class_name}</p>
              <p>Semestre ${rc.semester}</p>
            </div>
            
            ${rc.average ? `
              <div class="general-average">
                <div class="average-label">Moyenne générale</div>
                <div class="average-value ${this.getAverageClass(rc.average)}">${rc.average.toFixed(2)}/20</div>
              </div>
            ` : ''}
          </div>
          
          <div class="grades-section">
            <h5>Notes par matière</h5>
            <div class="grades-table">
              ${Object.keys(subjectAverages).map(subject => `
                <div class="grade-row">
                  <div class="subject-name">${subject}</div>
                  <div class="subject-average ${this.getAverageClass(subjectAverages[subject])}">
                    ${subjectAverages[subject].toFixed(2)}/20
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          
          ${rc.comments ? `
            <div class="comments-section">
              <h5>Commentaires</h5>
              <p>${rc.comments}</p>
            </div>
          ` : ''}
        </div>
      `, [
        { text: 'Fermer', class: 'btn-secondary', action: 'close' }
      ]);

      modal.show();
    } catch (error) {
      console.error('Erreur lors de l\'affichage du bulletin:', error);
      navigationManager.showError('Erreur lors de l\'affichage du bulletin');
    }
  }

  async publishReportCard(reportCardId) {
    try {
      await API.runQuery(
        'UPDATE report_cards SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['published', reportCardId]
      );

      await this.loadData(this.currentSchoolYear);
      navigationManager.showSuccess('Bulletin publié avec succès');
    } catch (error) {
      console.error('Erreur lors de la publication:', error);
      navigationManager.showError('Erreur lors de la publication du bulletin');
    }
  }
}

// Instance globale
const reportCardManager = new ReportCardManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ReportCardManager;
} else {
  window.ReportCardManager = ReportCardManager;
  window.reportCardManager = reportCardManager;
}
