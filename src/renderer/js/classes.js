// Gestionnaire des classes
class ClassManager {
  constructor() {
    this.table = document.getElementById('classes-table');
    this.addBtn = document.getElementById('add-class-btn');
    this.currentSchoolYearId = null;
    this.init();
  }

  init() {
    // Événement pour le bouton d'ajout
    this.addBtn.addEventListener('click', () => {
      this.showAddForm();
    });

    // Écouter les changements de page
    document.addEventListener('pageChanged', (e) => {
      if (e.detail.page === 'classes') {
        this.loadData();
      }
    });

    // Écouter les changements d'année scolaire
    document.addEventListener('schoolYearChanged', (e) => {
      this.currentSchoolYearId = e.detail.schoolYearId;
      this.loadData();
    });
  }

  async loadData() {
    if (!this.currentSchoolYearId) {
      this.renderEmptyTable();
      return;
    }

    try {
      const classes = await API.getClasses(this.currentSchoolYearId);
      this.renderTable(classes);
    } catch (error) {
      console.error('Erreur lors du chargement des classes:', error);
      navigationManager.showError('Impossible de charger les classes');
    }
  }

  renderTable(classes) {
    const tbody = this.table.querySelector('tbody');
    
    if (classes.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Aucune classe trouvée</td></tr>';
      return;
    }

    tbody.innerHTML = classes.map(cls => `
      <tr>
        <td>
          <div class="d-flex align-items-center">
            <div class="class-icon me-2">
              <i class="fas fa-chalkboard"></i>
            </div>
            <div>
              <strong>${cls.name}</strong>
              <div class="text-sm text-muted">${cls.school_year_name}</div>
            </div>
          </div>
        </td>
        <td>
          <span class="badge badge-info">${cls.level}</span>
        </td>
        <td>
          <div class="text-sm">
            <div>Scolarité: ${Utils.formatCurrency(cls.tuition_fee)}</div>
            <div>Fournitures: ${Utils.formatCurrency(cls.supplies_fee)}</div>
            <div>Cantine: ${Utils.formatCurrency(cls.canteen_fee)}</div>
          </div>
        </td>
        <td>
          <div class="d-flex align-items-center">
            <span class="me-2">${cls.student_count || 0}</span>
            <div class="progress" style="width: 60px; height: 8px;">
              <div class="progress-bar" style="width: ${Math.min((cls.student_count || 0) / cls.max_students * 100, 100)}%"></div>
            </div>
            <span class="text-sm text-muted ms-2">/${cls.max_students}</span>
          </div>
        </td>
        <td>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-primary" onclick="classManager.viewStudents(${cls.id})" title="Voir les élèves">
              <i class="fas fa-users"></i>
            </button>
            <button class="btn btn-sm btn-secondary" onclick="classManager.showEditForm(${cls.id})" title="Modifier">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn btn-sm btn-warning" onclick="classManager.generatePayments(${cls.id})" title="Générer les paiements">
              <i class="fas fa-money-bill-wave"></i>
            </button>
            <button class="btn btn-sm btn-info" onclick="classManager.viewStatistics(${cls.id})" title="Statistiques">
              <i class="fas fa-chart-bar"></i>
            </button>
            <button class="btn btn-sm btn-danger" onclick="classManager.deleteClass(${cls.id})" title="Supprimer">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  renderEmptyTable() {
    const tbody = this.table.querySelector('tbody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Sélectionnez une année scolaire pour voir les classes</td></tr>';
  }

  showAddForm() {
    if (!this.currentSchoolYearId) {
      navigationManager.showError('Veuillez sélectionner une année scolaire');
      return;
    }

    modalManager.createClassForm({}, this.currentSchoolYearId);
    modalManager.saveClass = (id) => this.saveClass(id, this.currentSchoolYearId);
  }

  showEditForm(classId) {
    API.query('SELECT * FROM classes WHERE id = ?', [classId])
      .then(classes => {
        if (classes.length > 0) {
          modalManager.createClassForm(classes[0], this.currentSchoolYearId);
          modalManager.saveClass = (id) => this.saveClass(id, this.currentSchoolYearId);
        }
      })
      .catch(error => {
        console.error('Erreur lors du chargement de la classe:', error);
        navigationManager.showError('Impossible de charger la classe');
      });
  }

  async saveClass(id, schoolYearId) {
    const form = document.getElementById('class-form');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const normalizeAmount = (val) => {
      if (typeof val !== 'string') return Number(val) || 0;
      const cleaned = val.replace(/\s/g, '').replace(',', '.');
      return Number(cleaned) || 0;
    };

    const formData = {
      name: document.getElementById('class-name').value.trim(),
      level: document.getElementById('class-level').value,
      tuition_fee: normalizeAmount(document.getElementById('tuition-fee').value),
      supplies_fee: normalizeAmount(document.getElementById('supplies-fee').value),
      canteen_fee: normalizeAmount(document.getElementById('canteen-fee').value),
      max_students: parseInt(document.getElementById('max-students').value) || 40,
      school_year_id: schoolYearId
    };

    // Validation
    if (!formData.name) {
      navigationManager.showError('Le nom de la classe est obligatoire');
      return;
    }

    if (!formData.level) {
      navigationManager.showError('Le niveau de la classe est obligatoire');
      return;
    }

    try {
      if (id) {
        // Mise à jour
        await API.query(
          'UPDATE classes SET name = ?, level = ?, tuition_fee = ?, supplies_fee = ?, canteen_fee = ?, max_students = ? WHERE id = ?',
          [formData.name, formData.level, formData.tuition_fee, formData.supplies_fee, formData.canteen_fee, formData.max_students, id]
        );
        navigationManager.showSuccess('Classe modifiée avec succès');
      } else {
        // Création
        await API.createClass(formData);
        navigationManager.showSuccess('Classe créée avec succès');
      }

      modalManager.close();
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      
      if (error.message.includes('Duplicate entry')) {
        navigationManager.showError('Une classe avec ce nom existe déjà pour cette année scolaire');
      } else {
        navigationManager.showError('Erreur lors de la sauvegarde de la classe');
      }
    }
  }

  async deleteClass(classId) {
    const confirmed = await Utils.confirmDelete('cette classe');
    if (!confirmed) return;

    try {
      // Vérifier s'il y a des élèves dans cette classe
      const students = await API.query('SELECT COUNT(*) as count FROM students WHERE class_id = ? AND is_active = TRUE', [classId]);
      
      if (students[0].count > 0) {
        navigationManager.showError('Impossible de supprimer une classe contenant des élèves actifs');
        return;
      }

      await API.query('DELETE FROM classes WHERE id = ?', [classId]);
      navigationManager.showSuccess('Classe supprimée avec succès');
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      navigationManager.showError('Erreur lors de la suppression de la classe');
    }
  }

  async viewStudents(classId) {
    // Naviguer vers la page des élèves avec filtre sur la classe
    navigationManager.navigateTo('students');
    
    // Attendre que la page soit chargée puis appliquer le filtre
    setTimeout(() => {
      const classFilter = document.getElementById('class-filter');
      if (classFilter) {
        classFilter.value = classId;
        // Déclencher l'événement de changement
        classFilter.dispatchEvent(new Event('change'));
      }
    }, 100);
  }

  async generatePayments(classId) {
    try {
      // Récupérer les informations de la classe
      const classes = await API.query('SELECT * FROM classes WHERE id = ?', [classId]);
      if (classes.length === 0) {
        throw new Error('Classe introuvable');
      }

      const cls = classes[0];
      
      // Récupérer les élèves de la classe
      const students = await API.getStudents(classId);
      if (students.length === 0) {
        navigationManager.showError('Aucun élève trouvé dans cette classe');
        return;
      }

      // Demander confirmation
      const confirmed = confirm(`Générer les paiements pour ${students.length} élèves de la classe ${cls.name} ?`);
      if (!confirmed) return;

      // Générer les paiements
      const payments = [];
      const currentDate = new Date();
      
      for (const student of students) {
        // Paiement de scolarité (mensuel)
        for (let month = 0; month < 10; month++) {
          const dueDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + month, 1);
          payments.push({
            student_id: student.id,
            payment_type: 'tuition',
            amount: cls.tuition_fee / 10, // Répartition sur 10 mois
            due_date: Utils.formatDate(dueDate, 'YYYY-MM-DD'),
            status: 'pending'
          });
        }

        // Paiement des fournitures (une fois)
        if (cls.supplies_fee > 0) {
          payments.push({
            student_id: student.id,
            payment_type: 'supplies',
            amount: cls.supplies_fee,
            due_date: Utils.formatDate(currentDate, 'YYYY-MM-DD'),
            status: 'pending'
          });
        }

        // Paiement de cantine (mensuel)
        for (let month = 0; month < 10; month++) {
          const dueDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + month, 1);
          payments.push({
            student_id: student.id,
            payment_type: 'canteen',
            amount: cls.canteen_fee / 10,
            due_date: Utils.formatDate(dueDate, 'YYYY-MM-DD'),
            status: 'pending'
          });
        }
      }

      // Insérer les paiements
      await API.bulkCreatePayments(payments);
      
      navigationManager.showSuccess(`${payments.length} paiements générés avec succès pour ${students.length} élèves`);

    } catch (error) {
      console.error('Erreur lors de la génération des paiements:', error);
      navigationManager.showError('Erreur lors de la génération des paiements');
    }
  }

  async viewStatistics(classId) {
    try {
      const stats = await API.getClassStatistics(classId);
      if (!stats) {
        navigationManager.showError('Statistiques non disponibles pour cette classe');
        return;
      }

      const modalContent = `
        <div class="stats-grid mb-4">
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, var(--primary-color), var(--primary-dark));">
              <i class="fas fa-users"></i>
            </div>
            <div class="stat-content">
              <h3 class="stat-number">${stats.student_count}</h3>
              <p class="stat-label">Élèves inscrits</p>
            </div>
          </div>
          
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, var(--success-color), #059669);">
              <i class="fas fa-money-bill-wave"></i>
            </div>
            <div class="stat-content">
              <h3 class="stat-number">${Utils.formatCurrency(stats.total_amount)}</h3>
              <p class="stat-label">Montant total</p>
            </div>
          </div>
          
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, var(--warning-color), #d97706);">
              <i class="fas fa-check-circle"></i>
            </div>
            <div class="stat-content">
              <h3 class="stat-number">${Utils.formatCurrency(stats.paid_amount)}</h3>
              <p class="stat-label">Montant perçu</p>
            </div>
          </div>
          
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, var(--danger-color), #dc2626);">
              <i class="fas fa-clock"></i>
            </div>
            <div class="stat-content">
              <h3 class="stat-number">${Utils.formatCurrency(stats.pending_amount)}</h3>
              <p class="stat-label">Montant en attente</p>
            </div>
          </div>
        </div>
        
        <div class="progress mb-3">
          <div class="progress-bar" style="width: ${stats.total_amount > 0 ? (stats.paid_amount / stats.total_amount * 100) : 0}%"></div>
        </div>
        <div class="text-center text-sm text-muted">
          Taux de recouvrement: ${stats.total_amount > 0 ? Math.round(stats.paid_amount / stats.total_amount * 100) : 0}%
        </div>
      `;

      modalManager.open('Statistiques de la classe', modalContent, {
        hideSave: true,
        cancelText: 'Fermer'
      });

    } catch (error) {
      console.error('Erreur lors du chargement des statistiques:', error);
      navigationManager.showError('Erreur lors du chargement des statistiques');
    }
  }

  // Méthode pour créer une classe basée sur une autre
  async duplicateClass(classId, newSchoolYearId) {
    try {
      const originalClass = await API.query('SELECT * FROM classes WHERE id = ?', [classId]);
      if (originalClass.length === 0) {
        throw new Error('Classe introuvable');
      }

      const cls = originalClass[0];
      const newClassData = {
        name: cls.name,
        level: cls.level,
        school_year_id: newSchoolYearId,
        tuition_fee: cls.tuition_fee,
        supplies_fee: cls.supplies_fee,
        canteen_fee: cls.canteen_fee,
        max_students: cls.max_students
      };

      const newClassId = await API.createClass(newClassData);
      navigationManager.showSuccess('Classe dupliquée avec succès');
      
      this.loadData();
      return newClassId;

    } catch (error) {
      console.error('Erreur lors de la duplication:', error);
      navigationManager.showError('Erreur lors de la duplication de la classe');
    }
  }
}

// Instance globale
const classManager = new ClassManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ClassManager;
} else {
  window.ClassManager = ClassManager;
  window.classManager = classManager;
}
