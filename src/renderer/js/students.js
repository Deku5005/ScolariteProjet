// Gestionnaire des élèves
class StudentManager {
  constructor() {
    this.table = document.getElementById('students-table');
    this.addBtn = document.getElementById('add-student-btn');
    this.classFilter = document.getElementById('class-filter');
    this.currentSchoolYearId = null;
    this.currentClassId = null;
    this.init();
  }

  init() {
    // Événement pour le bouton d'ajout
    this.addBtn.addEventListener('click', () => {
      this.showAddForm();
    });

    // Événement pour le filtre de classe
    this.classFilter.addEventListener('change', (e) => {
      this.currentClassId = e.target.value;
      this.loadData();
    });

    // Écouter les changements de page
    document.addEventListener('pageChanged', (e) => {
      if (e.detail.page === 'students') {
        this.loadData();
      }
    });

    // Écouter les changements d'année scolaire
    document.addEventListener('schoolYearChanged', (e) => {
      this.currentSchoolYearId = e.detail.schoolYearId;
      this.currentClassId = null;
      this.loadData();
    });
  }

  async loadData() {
    if (!this.currentSchoolYearId) {
      this.renderEmptyTable();
      return;
    }

    try {
      let students;
      
      if (this.currentClassId) {
        // Charger les élèves d'une classe spécifique
        students = await API.getStudents(this.currentClassId);
      } else {
        // Charger tous les élèves de l'année scolaire
        students = await API.query(`
          SELECT s.*, c.name as class_name, c.level, sy.name as school_year_name
          FROM students s
          JOIN classes c ON s.class_id = c.id
          JOIN school_years sy ON c.school_year_id = sy.id
          WHERE sy.id = ? AND s.is_active = TRUE
          ORDER BY c.level, c.name, s.last_name, s.first_name
        `, [this.currentSchoolYearId]);
      }

      this.renderTable(students);
    } catch (error) {
      console.error('Erreur lors du chargement des élèves:', error);
      navigationManager.showError('Impossible de charger les élèves');
    }
  }

  renderTable(students) {
    const tbody = this.table.querySelector('tbody');
    
    if (students.length === 0) {
      const message = this.currentClassId ? 'Aucun élève trouvé dans cette classe' : 'Aucun élève trouvé';
      tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">${message}</td></tr>`;
      return;
    }

    tbody.innerHTML = students.map(student => `
      <tr>
        <td>
          <div class="d-flex align-items-center">
            <div class="student-avatar me-2">
              <i class="fas fa-user"></i>
            </div>
            <div>
              <strong>${student.last_name}</strong>
            </div>
          </div>
        </td>
        <td>${student.first_name}</td>
        <td>
          <div>
            <span class="badge badge-info">${student.level}</span>
            <div class="text-sm text-muted">${student.class_name}</div>
          </div>
        </td>
        <td>
          ${student.date_of_birth ? `
            <div>${Utils.formatDate(student.date_of_birth)}</div>
            <div class="text-sm text-muted">${Utils.calculateAge(student.date_of_birth)} ans</div>
          ` : '<span class="text-muted">Non renseigné</span>'}
        </td>
        <td>
          ${student.parent_phone || '<span class="text-muted">Non renseigné</span>'}
        </td>
        <td>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-primary" onclick="studentManager.viewStudent(${student.id})" title="Voir les détails">
              <i class="fas fa-eye"></i>
            </button>
            <button class="btn btn-sm btn-secondary" onclick="studentManager.showEditForm(${student.id})" title="Modifier">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn btn-sm btn-warning" onclick="studentManager.viewPayments(${student.id})" title="Voir les paiements">
              <i class="fas fa-money-bill-wave"></i>
            </button>
            <button class="btn btn-sm btn-info" onclick="studentManager.viewHistory(${student.id})" title="Historique">
              <i class="fas fa-history"></i>
            </button>
            <button class="btn btn-sm btn-danger" onclick="studentManager.deleteStudent(${student.id})" title="Supprimer">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  renderEmptyTable() {
    const tbody = this.table.querySelector('tbody');
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Sélectionnez une année scolaire pour voir les élèves</td></tr>';
  }

  showAddForm() {
    if (!this.currentSchoolYearId) {
      navigationManager.showError('Veuillez sélectionner une année scolaire');
      return;
    }

    // Si une classe est sélectionnée, l'utiliser, sinon demander à l'utilisateur
    if (this.currentClassId) {
      modalManager.createStudentForm({}, this.currentClassId);
      modalManager.saveStudent = (id) => this.saveStudent(id, this.currentClassId);
    } else {
      this.showClassSelectorModal();
    }
  }

  showClassSelectorModal() {
    const content = `
      <form id="class-selector-form">
        <div class="form-group">
          <label class="form-label" for="student-class">Classe *</label>
          <select id="student-class" class="form-select" required>
            <option value="">Sélectionner une classe</option>
          </select>
        </div>
      </form>
    `;

    modalManager.open('Sélectionner la classe', content, {
      onSave: () => this.proceedWithStudentForm(),
      saveText: 'Continuer'
    });

    // Charger les classes
    this.loadClassesForSelector();
  }

  async loadClassesForSelector() {
    try {
      const classes = await API.getClasses(this.currentSchoolYearId);
      const selector = document.getElementById('student-class');
      
      classes.forEach(cls => {
        const option = document.createElement('option');
        option.value = cls.id;
        option.textContent = `${cls.level} - ${cls.name}`;
        selector.appendChild(option);
      });
    } catch (error) {
      console.error('Erreur lors du chargement des classes:', error);
    }
  }

  proceedWithStudentForm() {
    const selectedClassId = document.getElementById('student-class').value;
    if (!selectedClassId) {
      navigationManager.showError('Veuillez sélectionner une classe');
      return;
    }

    modalManager.close();
    modalManager.createStudentForm({}, selectedClassId);
    modalManager.saveStudent = (id) => this.saveStudent(id, selectedClassId);
  }

  showEditForm(studentId) {
    API.query('SELECT * FROM students WHERE id = ?', [studentId])
      .then(students => {
        if (students.length > 0) {
          const student = students[0];
          modalManager.createStudentForm(student, student.class_id);
          modalManager.saveStudent = (id) => this.saveStudent(id, student.class_id);
        }
      })
      .catch(error => {
        console.error('Erreur lors du chargement de l\'élève:', error);
        navigationManager.showError('Impossible de charger l\'élève');
      });
  }

  async saveStudent(id, classId) {
    const form = document.getElementById('student-form');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = {
      first_name: document.getElementById('first-name').value.trim(),
      last_name: document.getElementById('last-name').value.trim(),
      date_of_birth: document.getElementById('date-of-birth').value,
      gender: document.getElementById('gender').value,
      parent_name: document.getElementById('parent-name').value.trim(),
      parent_phone: document.getElementById('parent-phone').value.trim(),
      parent_email: document.getElementById('parent-email').value.trim(),
      address: document.getElementById('address').value.trim(),
      enrollment_date: document.getElementById('enrollment-date').value,
      class_id: classId
    };

    // Validation
    if (!formData.first_name || !formData.last_name) {
      navigationManager.showError('Le prénom et le nom sont obligatoires');
      return;
    }

    if (!formData.gender) {
      navigationManager.showError('Le sexe est obligatoire');
      return;
    }

    if (formData.parent_email && !Utils.isValidEmail(formData.parent_email)) {
      navigationManager.showError('L\'adresse email n\'est pas valide');
      return;
    }

    if (formData.parent_phone && !Utils.isValidPhone(formData.parent_phone)) {
      navigationManager.showError('Le numéro de téléphone n\'est pas valide');
      return;
    }

    try {
      if (id) {
        // Mise à jour
        await API.query(
          'UPDATE students SET first_name = ?, last_name = ?, date_of_birth = ?, gender = ?, parent_name = ?, parent_phone = ?, parent_email = ?, address = ?, enrollment_date = ?, class_id = ? WHERE id = ?',
          [formData.first_name, formData.last_name, formData.date_of_birth, formData.gender, formData.parent_name, formData.parent_phone, formData.parent_email, formData.address, formData.enrollment_date, formData.class_id, id]
        );
        navigationManager.showSuccess('Élève modifié avec succès');
      } else {
        // Création
        await API.createStudent(formData);
        navigationManager.showSuccess('Élève créé avec succès');
      }

      modalManager.close();
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      navigationManager.showError('Erreur lors de la sauvegarde de l\'élève');
    }
  }

  async deleteStudent(studentId) {
    const confirmed = await Utils.confirmDelete('cet élève');
    if (!confirmed) return;

    try {
      await API.deleteStudent(studentId);
      navigationManager.showSuccess('Élève supprimé avec succès');
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      navigationManager.showError('Erreur lors de la suppression de l\'élève');
    }
  }

  async viewStudent(studentId) {
    try {
      const students = await API.query(`
        SELECT s.*, c.name as class_name, c.level, sy.name as school_year_name
        FROM students s
        JOIN classes c ON s.class_id = c.id
        JOIN school_years sy ON c.school_year_id = sy.id
        WHERE s.id = ?
      `, [studentId]);

      if (students.length === 0) {
        navigationManager.showError('Élève introuvable');
        return;
      }

      const student = students[0];
      const content = `
        <div class="student-profile">
          <div class="d-flex align-items-center mb-4">
            <div class="student-avatar-large me-3">
              <i class="fas fa-user"></i>
            </div>
            <div>
              <h3>${Utils.formatName(student.first_name, student.last_name)}</h3>
              <p class="text-muted">${student.class_name} - ${student.school_year_name}</p>
            </div>
          </div>
          
          <div class="row">
            <div class="col-md-6">
              <h5>Informations personnelles</h5>
              <table class="table table-sm">
                <tr><td><strong>Date de naissance:</strong></td><td>${student.date_of_birth ? Utils.formatDate(student.date_of_birth) : 'Non renseigné'}</td></tr>
                <tr><td><strong>Âge:</strong></td><td>${student.date_of_birth ? Utils.calculateAge(student.date_of_birth) + ' ans' : 'Non calculable'}</td></tr>
                <tr><td><strong>Sexe:</strong></td><td>${student.gender === 'M' ? 'Masculin' : 'Féminin'}</td></tr>
                <tr><td><strong>Date d'inscription:</strong></td><td>${Utils.formatDate(student.enrollment_date)}</td></tr>
              </table>
            </div>
            
            <div class="col-md-6">
              <h5>Informations de contact</h5>
              <table class="table table-sm">
                <tr><td><strong>Parent/Tuteur:</strong></td><td>${student.parent_name || 'Non renseigné'}</td></tr>
                <tr><td><strong>Téléphone:</strong></td><td>${student.parent_phone || 'Non renseigné'}</td></tr>
                <tr><td><strong>Email:</strong></td><td>${student.parent_email || 'Non renseigné'}</td></tr>
                <tr><td><strong>Adresse:</strong></td><td>${student.address || 'Non renseignée'}</td></tr>
              </table>
            </div>
          </div>
        </div>
      `;

      modalManager.open('Détails de l\'élève', content, {
        hideSave: true,
        cancelText: 'Fermer'
      });

    } catch (error) {
      console.error('Erreur lors du chargement des détails:', error);
      navigationManager.showError('Erreur lors du chargement des détails de l\'élève');
    }
  }

  async viewPayments(studentId) {
    try {
      const payments = await API.getPayments(studentId);
      const student = await API.query('SELECT first_name, last_name FROM students WHERE id = ?', [studentId]);
      
      if (student.length === 0) {
        navigationManager.showError('Élève introuvable');
        return;
      }

      const studentName = Utils.formatName(student[0].first_name, student[0].last_name);
      
      let content = `
        <h5>Paiements de ${studentName}</h5>
        <div class="table-responsive">
          <table class="table table-sm">
            <thead>
              <tr>
                <th>Type</th>
                <th>Montant</th>
                <th>Échéance</th>
                <th>Statut</th>
                <th>Date de paiement</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
      `;

      if (payments.length === 0) {
        content += '<tr><td colspan="6" class="text-center text-muted">Aucun paiement trouvé</td></tr>';
      } else {
        payments.forEach(payment => {
          const statusColor = Utils.getStatusColor(payment.status);
          content += `
            <tr>
              <td>${this.getPaymentTypeLabel(payment.payment_type)}</td>
              <td>${Utils.formatCurrency(payment.amount)}</td>
              <td>${Utils.formatDate(payment.due_date)}</td>
              <td><span class="badge badge-${statusColor}">${this.getStatusLabel(payment.status)}</span></td>
              <td>${payment.paid_date ? Utils.formatDate(payment.paid_date) : '-'}</td>
              <td>
                <button class="btn btn-sm btn-primary" onclick="studentManager.editPayment(${payment.id})">
                  <i class="fas fa-edit"></i>
                </button>
              </td>
            </tr>
          `;
        });
      }

      content += `
            </tbody>
          </table>
        </div>
      `;

      modalManager.open('Paiements de l\'élève', content, {
        hideSave: true,
        cancelText: 'Fermer'
      });

    } catch (error) {
      console.error('Erreur lors du chargement des paiements:', error);
      navigationManager.showError('Erreur lors du chargement des paiements');
    }
  }

  async viewHistory(studentId) {
    try {
      const history = await API.getStudentHistory(studentId);
      const student = await API.query('SELECT first_name, last_name FROM students WHERE id = ?', [studentId]);
      
      if (student.length === 0) {
        navigationManager.showError('Élève introuvable');
        return;
      }

      const studentName = Utils.formatName(student[0].first_name, student[0].last_name);
      
      let content = `
        <h5>Historique de ${studentName}</h5>
        <div class="timeline">
      `;

      if (history.length === 0) {
        content += '<p class="text-center text-muted">Aucun historique disponible</p>';
      } else {
        history.forEach(item => {
          content += `
            <div class="timeline-item">
              <div class="timeline-marker">
                <i class="fas fa-${item.type === 'class' ? 'chalkboard' : 'exchange-alt'}"></i>
              </div>
              <div class="timeline-content">
                <h6>${item.description}</h6>
                <p class="text-muted">${item.school_year} - ${Utils.formatDate(item.date)}</p>
              </div>
            </div>
          `;
        });
      }

      content += '</div>';

      modalManager.open('Historique de l\'élève', content, {
        hideSave: true,
        cancelText: 'Fermer'
      });

    } catch (error) {
      console.error('Erreur lors du chargement de l\'historique:', error);
      navigationManager.showError('Erreur lors du chargement de l\'historique');
    }
  }

  editPayment(paymentId) {
    // Cette méthode sera implémentée dans le module payments.js
    navigationManager.navigateTo('payments');
    // Déclencher l'édition du paiement
    setTimeout(() => {
      const event = new CustomEvent('editPayment', { detail: { paymentId } });
      document.dispatchEvent(event);
    }, 100);
  }

  getPaymentTypeLabel(type) {
    const labels = {
      'tuition': 'Scolarité',
      'supplies': 'Fournitures',
      'canteen': 'Cantine'
    };
    return labels[type] || type;
  }

  getStatusLabel(status) {
    const labels = {
      'pending': 'En attente',
      'paid': 'Payé',
      'overdue': 'En retard'
    };
    return labels[status] || status;
  }
}

// Instance globale
const studentManager = new StudentManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StudentManager;
} else {
  window.StudentManager = StudentManager;
  window.studentManager = studentManager;
}
