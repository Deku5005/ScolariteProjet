// Gestionnaire des paiements
class PaymentManager {
  constructor() {
    this.table = document.getElementById('payments-table');
    this.addBtn = document.getElementById('add-payment-btn');
    this.classFilter = document.getElementById('payment-class-filter');
    this.statusFilter = document.getElementById('payment-status-filter');
    this.currentSchoolYearId = null;
    this.currentClassId = null;
    this.currentStatus = null;
    this.init();
  }

  init() {
    // Événement pour le bouton d'ajout
    this.addBtn.addEventListener('click', () => {
      this.showAddForm();
    });

    // Événements pour les filtres
    this.classFilter.addEventListener('change', (e) => {
      this.currentClassId = e.target.value;
      this.loadData();
    });

    this.statusFilter.addEventListener('change', (e) => {
      this.currentStatus = e.target.value;
      this.loadData();
    });

    // Écouter les changements de page
    document.addEventListener('pageChanged', (e) => {
      if (e.detail.page === 'payments') {
        this.loadData();
      }
    });

    // Écouter les changements d'année scolaire
    document.addEventListener('schoolYearChanged', (e) => {
      this.currentSchoolYearId = e.detail.schoolYearId;
      this.currentClassId = null;
      this.currentStatus = null;
      this.loadData();
    });

    // Écouter les événements d'édition de paiement
    document.addEventListener('editPayment', (e) => {
      this.showEditForm(e.detail.paymentId);
    });
  }

  async loadData() {
    if (!this.currentSchoolYearId) {
      this.renderEmptyTable();
      return;
    }

    try {
      let payments;
      
      if (this.currentClassId) {
        // Charger les paiements d'une classe spécifique
        payments = await this.getPaymentsByClass(this.currentClassId);
      } else {
        // Charger tous les paiements de l'année scolaire
        payments = await this.getAllPayments(this.currentSchoolYearId);
      }

      // Appliquer le filtre de statut si nécessaire
      if (this.currentStatus) {
        payments = payments.filter(p => p.status === this.currentStatus);
      }

      this.renderTable(payments);
    } catch (error) {
      console.error('Erreur lors du chargement des paiements:', error);
      navigationManager.showError('Impossible de charger les paiements');
    }
  }

  async getPaymentsByClass(classId) {
    const sql = `
      SELECT p.*, s.first_name, s.last_name, c.name as class_name, c.level
      FROM payments p
      JOIN students s ON p.student_id = s.id
      JOIN classes c ON s.class_id = c.id
      WHERE s.class_id = ? AND s.is_active = TRUE
      ORDER BY p.due_date DESC, s.last_name, s.first_name
    `;
    return await API.query(sql, [classId]);
  }

  async getAllPayments(schoolYearId) {
    const sql = `
      SELECT p.*, s.first_name, s.last_name, c.name as class_name, c.level
      FROM payments p
      JOIN students s ON p.student_id = s.id
      JOIN classes c ON s.class_id = c.id
      JOIN school_years sy ON c.school_year_id = sy.id
      WHERE sy.id = ? AND s.is_active = TRUE
      ORDER BY p.due_date DESC, c.level, c.name, s.last_name, s.first_name
    `;
    return await API.query(sql, [schoolYearId]);
  }

  renderTable(payments) {
    const tbody = this.table.querySelector('tbody');
    
    if (payments.length === 0) {
      const message = this.currentClassId ? 'Aucun paiement trouvé pour cette classe' : 'Aucun paiement trouvé';
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">${message}</td></tr>`;
      return;
    }

    tbody.innerHTML = payments.map(payment => {
      const statusColor = Utils.getStatusColor(payment.status);
      const isOverdue = payment.status !== 'paid' && new Date(payment.due_date) < new Date();
      const rowClass = isOverdue ? 'table-warning' : '';
      
      return `
        <tr class="${rowClass}">
          <td>
            <div class="d-flex align-items-center">
              <div class="student-avatar me-2">
                <i class="fas fa-user"></i>
              </div>
              <div>
                <strong>${Utils.formatName(payment.first_name, payment.last_name)}</strong>
                <div class="text-sm text-muted">${payment.class_name}</div>
              </div>
            </div>
          </td>
          <td>
            <span class="badge badge-info">${payment.level}</span>
            <div class="text-sm text-muted">${payment.class_name}</div>
          </td>
          <td>
            <span class="badge badge-secondary">${this.getPaymentTypeLabel(payment.payment_type)}</span>
          </td>
          <td>
            <strong>${Utils.formatCurrency(payment.amount)}</strong>
          </td>
          <td>
            <div>${Utils.formatDate(payment.due_date)}</div>
            ${isOverdue ? '<div class="text-sm text-danger">En retard</div>' : ''}
          </td>
          <td>
            <span class="badge badge-${statusColor}">${this.getStatusLabel(payment.status)}</span>
          </td>
          <td>
            <div class="d-flex gap-2">
              ${payment.status !== 'paid' ? `
                <button class="btn btn-sm btn-success" onclick="paymentManager.markAsPaid(${payment.id})" title="Marquer comme payé">
                  <i class="fas fa-check"></i>
                </button>
              ` : ''}
              <button class="btn btn-sm btn-secondary" onclick="paymentManager.showEditForm(${payment.id})" title="Modifier">
                <i class="fas fa-edit"></i>
              </button>
              <button class="btn btn-sm btn-danger" onclick="paymentManager.deletePayment(${payment.id})" title="Supprimer">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  renderEmptyTable() {
    const tbody = this.table.querySelector('tbody');
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Sélectionnez une année scolaire pour voir les paiements</td></tr>';
  }

  showAddForm() {
    if (!this.currentSchoolYearId) {
      navigationManager.showError('Veuillez sélectionner une année scolaire');
      return;
    }

    // Si une classe est sélectionnée, l'utiliser, sinon demander à l'utilisateur
    if (this.currentClassId) {
      this.showStudentSelectorModal();
    } else {
      this.showClassSelectorModal();
    }
  }

  showClassSelectorModal() {
    const content = `
      <form id="payment-class-selector-form">
        <div class="form-group">
          <label class="form-label" for="payment-class-selector">Classe *</label>
          <select id="payment-class-selector" class="form-select" required>
            <option value="">Sélectionner une classe</option>
          </select>
        </div>
      </form>
    `;

    modalManager.open('Sélectionner la classe', content, {
      onSave: () => this.proceedWithClassSelection(),
      saveText: 'Continuer'
    });

    // Charger les classes
    this.loadClassesForSelector();
  }

  async loadClassesForSelector() {
    try {
      const classes = await API.getClasses(this.currentSchoolYearId);
      const selector = document.getElementById('payment-class-selector');
      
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

  proceedWithClassSelection() {
    const selectedClassId = document.getElementById('payment-class-selector').value;
    if (!selectedClassId) {
      navigationManager.showError('Veuillez sélectionner une classe');
      return;
    }

    modalManager.close();
    this.currentClassId = selectedClassId;
    this.showStudentSelectorModal();
  }

  showStudentSelectorModal() {
    const content = `
      <form id="payment-student-selector-form">
        <div class="form-group">
          <label class="form-label" for="payment-student-selector">Élève *</label>
          <select id="payment-student-selector" class="form-select" required>
            <option value="">Sélectionner un élève</option>
          </select>
        </div>
      </form>
    `;

    modalManager.open('Sélectionner l\'élève', content, {
      onSave: () => this.proceedWithStudentSelection(),
      saveText: 'Continuer'
    });

    // Charger les élèves
    this.loadStudentsForSelector();
  }

  async loadStudentsForSelector() {
    try {
      const students = await API.getStudents(this.currentClassId);
      const selector = document.getElementById('payment-student-selector');
      
      students.forEach(student => {
        const option = document.createElement('option');
        option.value = student.id;
        option.textContent = Utils.formatName(student.first_name, student.last_name);
        selector.appendChild(option);
      });
    } catch (error) {
      console.error('Erreur lors du chargement des élèves:', error);
    }
  }

  proceedWithStudentSelection() {
    const selectedStudentId = document.getElementById('payment-student-selector').value;
    if (!selectedStudentId) {
      navigationManager.showError('Veuillez sélectionner un élève');
      return;
    }

    modalManager.close();
    modalManager.createPaymentForm({}, selectedStudentId);
    modalManager.savePayment = (id) => this.savePayment(id, selectedStudentId);
  }

  showEditForm(paymentId) {
    API.query('SELECT * FROM payments WHERE id = ?', [paymentId])
      .then(payments => {
        if (payments.length > 0) {
          const payment = payments[0];
          modalManager.createPaymentForm(payment, payment.student_id);
          modalManager.savePayment = (id) => this.savePayment(id, payment.student_id);
        }
      })
      .catch(error => {
        console.error('Erreur lors du chargement du paiement:', error);
        navigationManager.showError('Impossible de charger le paiement');
      });
  }

  async savePayment(id, studentId) {
    const form = document.getElementById('payment-form');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = {
      payment_type: document.getElementById('payment-type').value,
      amount: parseFloat(document.getElementById('payment-amount').value),
      due_date: document.getElementById('due-date').value,
      status: document.getElementById('payment-status').value,
      payment_method: document.getElementById('payment-method').value || null,
      paid_date: document.getElementById('paid-date').value || null,
      reference: document.getElementById('payment-reference').value.trim(),
      notes: document.getElementById('payment-notes').value.trim()
    };

    // Validation
    if (!formData.payment_type) {
      navigationManager.showError('Le type de paiement est obligatoire');
      return;
    }

    if (!formData.amount || formData.amount <= 0) {
      navigationManager.showError('Le montant doit être supérieur à 0');
      return;
    }

    if (!formData.due_date) {
      navigationManager.showError('La date d\'échéance est obligatoire');
      return;
    }

    // Si le statut est "payé", vérifier que les informations sont complètes
    if (formData.status === 'paid') {
      if (!formData.payment_method) {
        navigationManager.showError('Le mode de paiement est obligatoire pour un paiement marqué comme payé');
        return;
      }
      if (!formData.paid_date) {
        formData.paid_date = Utils.formatDate(new Date(), 'YYYY-MM-DD');
      }
    }

    try {
      if (id) {
        // Mise à jour
        await API.query(
          'UPDATE payments SET payment_type = ?, amount = ?, due_date = ?, status = ?, payment_method = ?, paid_date = ?, reference = ?, notes = ? WHERE id = ?',
          [formData.payment_type, formData.amount, formData.due_date, formData.status, formData.payment_method, formData.paid_date, formData.reference, formData.notes, id]
        );
        navigationManager.showSuccess('Paiement modifié avec succès');
      } else {
        // Création
        await API.createPayment({
          ...formData,
          student_id: studentId
        });
        navigationManager.showSuccess('Paiement créé avec succès');
      }

      modalManager.close();
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      navigationManager.showError('Erreur lors de la sauvegarde du paiement');
    }
  }

  async markAsPaid(paymentId) {
    try {
      const payment = await API.query('SELECT * FROM payments WHERE id = ?', [paymentId]);
      if (payment.length === 0) {
        navigationManager.showError('Paiement introuvable');
        return;
      }

      // Marquer comme payé avec la date actuelle
      await API.updatePaymentStatus(paymentId, 'paid', 'cash', Utils.formatDate(new Date(), 'YYYY-MM-DD'));
      
      navigationManager.showSuccess('Paiement marqué comme payé');
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la mise à jour du paiement:', error);
      navigationManager.showError('Erreur lors de la mise à jour du paiement');
    }
  }

  async deletePayment(paymentId) {
    const confirmed = await Utils.confirmDelete('ce paiement');
    if (!confirmed) return;

    try {
      await API.query('DELETE FROM payments WHERE id = ?', [paymentId]);
      navigationManager.showSuccess('Paiement supprimé avec succès');
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      navigationManager.showError('Erreur lors de la suppression du paiement');
    }
  }

  // Méthode pour générer les paiements automatiquement pour une classe
  async generateClassPayments(classId) {
    try {
      const classes = await API.query('SELECT * FROM classes WHERE id = ?', [classId]);
      if (classes.length === 0) {
        throw new Error('Classe introuvable');
      }

      const cls = classes[0];
      const students = await API.getStudents(classId);
      
      if (students.length === 0) {
        navigationManager.showError('Aucun élève trouvé dans cette classe');
        return;
      }

      const confirmed = confirm(`Générer les paiements pour ${students.length} élèves de la classe ${cls.name} ?`);
      if (!confirmed) return;

      const payments = [];
      const currentDate = new Date();
      
      for (const student of students) {
        // Vérifier si des paiements existent déjà pour cet élève
        const existingPayments = await API.getPayments(student.id);
        if (existingPayments.length > 0) {
          continue; // Passer cet élève s'il a déjà des paiements
        }

        // Paiement de scolarité (mensuel)
        for (let month = 0; month < 10; month++) {
          const dueDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + month, 1);
          payments.push({
            student_id: student.id,
            payment_type: 'tuition',
            amount: cls.tuition_fee / 10,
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

      if (payments.length > 0) {
        await API.bulkCreatePayments(payments);
        navigationManager.showSuccess(`${payments.length} paiements générés avec succès`);
      } else {
        navigationManager.showSuccess('Tous les élèves ont déjà des paiements configurés');
      }

      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la génération des paiements:', error);
      navigationManager.showError('Erreur lors de la génération des paiements');
    }
  }

  // Méthode pour exporter les paiements en CSV
  async exportPayments() {
    try {
      let payments;
      
      if (this.currentClassId) {
        payments = await this.getPaymentsByClass(this.currentClassId);
      } else {
        payments = await this.getAllPayments(this.currentSchoolYearId);
      }

      if (payments.length === 0) {
        navigationManager.showError('Aucun paiement à exporter');
        return;
      }

      // Préparer les données pour l'export
      const exportData = payments.map(payment => ({
        'Élève': Utils.formatName(payment.first_name, payment.last_name),
        'Classe': `${payment.level} - ${payment.class_name}`,
        'Type': this.getPaymentTypeLabel(payment.payment_type),
        'Montant': payment.amount,
        'Date d\'échéance': Utils.formatDate(payment.due_date),
        'Statut': this.getStatusLabel(payment.status),
        'Date de paiement': payment.paid_date ? Utils.formatDate(payment.paid_date) : '',
        'Mode de paiement': payment.payment_method || '',
        'Référence': payment.reference || '',
        'Notes': payment.notes || ''
      }));

      const filename = `paiements_${Utils.formatDate(new Date(), 'YYYY-MM-DD')}.csv`;
      Utils.exportToCSV(exportData, filename);
      
      navigationManager.showSuccess('Export des paiements réussi');

    } catch (error) {
      console.error('Erreur lors de l\'export:', error);
      navigationManager.showError('Erreur lors de l\'export des paiements');
    }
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
const paymentManager = new PaymentManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PaymentManager;
} else {
  window.PaymentManager = PaymentManager;
  window.paymentManager = paymentManager;
}
