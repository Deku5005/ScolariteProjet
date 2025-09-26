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

  async viewStudentPayments(studentId) {
    try {
      const payments = await API.getPayments(studentId);
      const student = await API.query('SELECT first_name, last_name FROM students WHERE id = ?', [studentId]);
      if (!student || student.length === 0) {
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
              </tr>
            </thead>
            <tbody>
      `;

      if (!payments || payments.length === 0) {
        content += '<tr><td colspan="5" class="text-center text-muted">Aucun paiement trouvé</td></tr>';
      } else {
        payments.forEach(p => {
          const statusColor = Utils.getStatusColor(p.status);
          content += `
            <tr>
              <td>${this.getPaymentTypeLabel(p.payment_type)}</td>
              <td>${Utils.formatCurrency(p.amount)}</td>
              <td>${Utils.formatDate(p.due_date)}</td>
              <td><span class="badge badge-${statusColor}">${this.getStatusLabel(p.status)}</span></td>
              <td>${p.paid_date ? Utils.formatDate(p.paid_date) : '-'}</td>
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
        cancelText: 'Fermer',
        saveText: 'Nouveau paiement',
        onSave: () => {
          // Nouveau paiement pour cet élève (sera marqué comme supplémentaire)
          modalManager.close();
          modalManager.createPaymentForm({}, studentId);
          // Spécifier que ce paiement ne doit pas apparaître dans la liste principale
          setTimeout(() => {
            const originalSave = modalManager.savePayment;
            modalManager.savePayment = async (id) => {
              await this.savePayment(id, studentId, { forceAdditional: true });
            };
            // Restaurer après fermeture du modal
          }, 0);
        }
      });
    } catch (error) {
      console.error('Erreur lors du chargement des paiements élève:', error);
      navigationManager.showError('Erreur lors du chargement des paiements');
    }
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
      WHERE s.class_id = ? AND s.is_active = TRUE AND COALESCE(p.is_additional, 0) = 0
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
      WHERE sy.id = ? AND s.is_active = TRUE AND COALESCE(p.is_additional, 0) = 0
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
                <button class="btn btn-sm btn-success" onclick="paymentManager.openPaymentDetails(${payment.id})" title="Ajouter un versement / Voir détails">
                  <i class="fas fa-hand-holding-usd"></i>
                </button>
              ` : ''}
              <button class="btn btn-sm btn-warning" onclick="paymentManager.viewStudentPayments(${payment.student_id})" title="Voir tous les paiements de l'élève">
                <i class="fas fa-list"></i>
              </button>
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
    // Si l'élève a déjà des paiements, rediriger vers les détails pour créer un nouveau paiement
    setTimeout(async () => {
      try {
        const existing = await API.getPayments(selectedStudentId);
        if (existing && existing.length > 0) {
          this.viewStudentPayments(Number(selectedStudentId));
          return;
        }
        // Aucun paiement existant: autoriser la création normale
        modalManager.createPaymentForm({}, selectedStudentId);
      } catch (e) {
        console.error('Vérification paiements existants échouée:', e);
        modalManager.createPaymentForm({}, selectedStudentId);
      }
    }, 0);
    // Auto-remplissage du montant selon le type de paiement choisi
    setTimeout(async () => {
      try {
        // Récupérer les infos de l'élève et sa classe
        const [student] = await API.query('SELECT * FROM students WHERE id = ?', [selectedStudentId]);
        if (!student) return;
        const [cls] = await API.query('SELECT * FROM classes WHERE id = ?', [student.class_id]);
        if (!cls) return;
        const existing = await API.getPayments(selectedStudentId);

        const typeSelect = document.getElementById('payment-type');
        const amountInput = document.getElementById('payment-amount');
        const summaryDiv = document.getElementById('payment-summary');
        if (!typeSelect || !amountInput) return;

        const setAmountForType = () => {
          const t = typeSelect.value;
          if (t === 'tuition') {
            // Si les paiements de scolarité sont mensuels ailleurs, ici on propose la totalité par défaut
            amountInput.value = cls.tuition_fee || 0;
          } else if (t === 'supplies') {
            amountInput.value = cls.supplies_fee || 0;
          } else if (t === 'canteen') {
            amountInput.value = cls.canteen_fee || 0;
          }

          // Calcul payé / dû / restant
          if (summaryDiv && t) {
            const feeByType = {
              tuition: Number(cls.tuition_fee) || 0,
              supplies: Number(cls.supplies_fee) || 0,
              canteen: Number(cls.canteen_fee) || 0
            };
            const cap = feeByType[t] || 0;
            const alreadyPaid = existing
              .filter(p => p.payment_type === t && p.status === 'paid')
              .reduce((s, p) => s + Number(p.amount || 0), 0);
            const pending = existing
              .filter(p => p.payment_type === t && p.status !== 'paid')
              .reduce((s, p) => s + Number(p.amount || 0), 0);
            const totalRecorded = alreadyPaid + pending;
            const remaining = Math.max(0, cap - alreadyPaid);
            summaryDiv.innerHTML = `Déjà payé: <strong>${Utils.formatCurrency(alreadyPaid)}</strong> | Doit payer: <strong>${Utils.formatCurrency(cap)}</strong> | Reste: <strong>${Utils.formatCurrency(remaining)}</strong>`;
          }
        };

        typeSelect.addEventListener('change', setAmountForType);
        // Initialiser si un type est déjà sélectionné
        setAmountForType();
      } catch (e) {
        console.error('Auto-remplissage montant échoué:', e);
      }
    }, 0);
    modalManager.savePayment = (id) => this.savePayment(id, selectedStudentId);
  }

  showEditForm(paymentId) {
    API.query('SELECT * FROM payments WHERE id = ?', [paymentId])
      .then(payments => {
        if (payments.length > 0) {
          const payment = payments[0];
          modalManager.createPaymentForm(payment, payment.student_id);
          // Attacher l'auto-remplissage au changement de type même en édition
          setTimeout(async () => {
            try {
              const [student] = await API.query('SELECT * FROM students WHERE id = ?', [payment.student_id]);
              if (!student) return;
              const [cls] = await API.query('SELECT * FROM classes WHERE id = ?', [student.class_id]);
              if (!cls) return;
              const typeSelect = document.getElementById('payment-type');
              const amountInput = document.getElementById('payment-amount');
              if (!typeSelect || !amountInput) return;
              const setAmountForType = () => {
                const t = typeSelect.value;
                if (t === 'tuition') {
                  amountInput.value = cls.tuition_fee || 0;
                } else if (t === 'supplies') {
                  amountInput.value = cls.supplies_fee || 0;
                } else if (t === 'canteen') {
                  amountInput.value = cls.canteen_fee || 0;
                }
              };
              typeSelect.addEventListener('change', setAmountForType);
            } catch (e) {
              console.error('Auto-remplissage montant (édition) échoué:', e);
            }
          }, 0);
          modalManager.savePayment = (id) => this.savePayment(id, payment.student_id);
        }
      })
      .catch(error => {
        console.error('Erreur lors du chargement du paiement:', error);
        navigationManager.showError('Impossible de charger le paiement');
      });
  }

  async savePayment(id, studentId, options = {}) {
    const form = document.getElementById('payment-form');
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
      payment_type: document.getElementById('payment-type').value,
      amount: normalizeAmount(document.getElementById('payment-amount').value),
      due_date: document.getElementById('due-date').value,
      status: document.getElementById('payment-status').value,
      payment_method: document.getElementById('payment-method').value || null,
      paid_date: document.getElementById('paid-date').value || null,
      reference: document.getElementById('payment-reference').value.trim(),
      notes: document.getElementById('payment-notes').value.trim(),
      is_additional: options.forceAdditional ? 1 : 0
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
      // Validation: ne pas dépasser le plafond par type (basé sur les frais de la classe)
      const [student] = await API.query('SELECT * FROM students WHERE id = ?', [studentId]);
      if (!student) {
        navigationManager.showError('Élève introuvable');
        return;
      }
      const [cls] = await API.query('SELECT * FROM classes WHERE id = ?', [student.class_id]);
      if (!cls) {
        navigationManager.showError('Classe introuvable');
        return;
      }

      const feeByType = {
        tuition: Number(cls.tuition_fee) || 0,
        supplies: Number(cls.supplies_fee) || 0,
        canteen: Number(cls.canteen_fee) || 0
      };

      const cap = feeByType[formData.payment_type] ?? 0;
      if (cap > 0) {
        // Somme des paiements déjà enregistrés pour ce type (exclure l'enregistrement en cours si édition)
        const params = [studentId, formData.payment_type];
        let sqlSum = 'SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE student_id = ? AND payment_type = ?';
        if (id) {
          sqlSum += ' AND id <> ?';
          params.push(id);
        }
        const result = await API.query(sqlSum, params);
        const existingTotal = Number((result && result[0] && result[0].total) || 0);
        const newTotal = existingTotal + formData.amount;
        if (newTotal - cap > 1e-6) {
          navigationManager.showError(`Le total des paiements pour ${this.getPaymentTypeLabel(formData.payment_type)} (${Utils.formatCurrency(newTotal)}) dépasse le plafond (${Utils.formatCurrency(cap)}).`);
          return;
        }
      }

      if (id) {
        // Mise à jour
        await API.query(
          'UPDATE payments SET payment_type = ?, amount = ?, due_date = ?, status = ?, payment_method = ?, paid_date = ?, reference = ?, notes = ? WHERE id = ?',
          [formData.payment_type, formData.amount, formData.due_date, formData.status, formData.payment_method, formData.paid_date, formData.reference, formData.notes, id]
        );
        navigationManager.showSuccess('Paiement modifié avec succès');
        document.dispatchEvent(new Event('paymentsUpdated'));
      } else {
        // Création
        await API.createPayment({
          ...formData,
          student_id: studentId
        });
        navigationManager.showSuccess('Paiement créé avec succès');
        document.dispatchEvent(new Event('paymentsUpdated'));
      }

      modalManager.close();
      this.loadData();
      document.dispatchEvent(new Event('paymentsUpdated'));

    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      navigationManager.showError('Erreur lors de la sauvegarde du paiement');
    }
  }

  async markAsPaid(paymentId) {
    // Conservée pour compatibilité, désormais on passe par openPaymentDetails
    this.openPaymentDetails(paymentId);
  }

  async openPaymentDetails(paymentId) {
    try {
      const [payment] = await API.query('SELECT * FROM payments WHERE id = ?', [paymentId]);
      if (!payment) {
        navigationManager.showError('Paiement introuvable');
        return;
      }
      const transactions = await API.getPaymentTransactions(paymentId);
      const totalPaid = transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const remaining = Math.max(0, Number(payment.amount) - totalPaid);

      const content = `
        <div class="mb-2">
          <div><strong>Type:</strong> ${this.getPaymentTypeLabel(payment.payment_type)}</div>
          <div><strong>Montant dû:</strong> ${Utils.formatCurrency(payment.amount)}</div>
          <div><strong>Échéance:</strong> ${Utils.formatDate(payment.due_date)}</div>
          <div><strong>Déjà payé:</strong> ${Utils.formatCurrency(totalPaid)}</div>
          <div><strong>Reste à payer:</strong> ${Utils.formatCurrency(remaining)}</div>
        </div>
        <div class="table-responsive">
          <table class="table table-sm">
            <thead>
              <tr>
                <th>Date</th>
                <th>Montant</th>
                <th>Mode</th>
                <th>Référence</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              ${transactions.length === 0 ? '<tr><td colspan="5" class="text-center text-muted">Aucun versement</td></tr>' : transactions.map(t => `
                <tr>
                  <td>${Utils.formatDate(t.paid_date)}</td>
                  <td>${Utils.formatCurrency(t.amount)}</td>
                  <td>${t.payment_method || '-'}</td>
                  <td>${t.reference || ''}</td>
                  <td>${t.notes || ''}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${payment.status !== 'paid' ? `
        <hr/>
        <form id="transaction-form">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
            <div class="form-group">
              <label class="form-label" for="tx-amount">Montant du versement</label>
              <input type="text" id="tx-amount" class="form-input" inputmode="decimal" required>
              <div class="form-help">Reste: ${Utils.formatCurrency(remaining)}</div>
            </div>
            <div class="form-group">
              <label class="form-label" for="tx-date">Date</label>
              <input type="date" id="tx-date" class="form-input" value="${Utils.formatDate(new Date(), 'YYYY-MM-DD')}">
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
            <div class="form-group">
              <label class="form-label" for="tx-method">Mode</label>
              <select id="tx-method" class="form-select">
                <option value="cash">Espèces</option>
                <option value="check">Chèque</option>
                <option value="transfer">Virement</option>
                <option value="other">Autre</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="tx-ref">Référence</label>
              <input type="text" id="tx-ref" class="form-input">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="tx-notes">Notes</label>
            <textarea id="tx-notes" class="form-textarea" rows="2"></textarea>
          </div>
        </form>
        ` : ''}
      `;

      modalManager.open('Détails du paiement', content, {
        saveText: payment.status !== 'paid' ? 'Ajouter le versement' : 'Fermer',
        hideSave: payment.status === 'paid',
        onSave: async () => {
          const normalizeAmount = (val) => {
            if (typeof val !== 'string') return Number(val) || 0;
            const cleaned = val.replace(/\s/g, '').replace(',', '.');
            return Number(cleaned) || 0;
          };
          const amount = normalizeAmount(document.getElementById('tx-amount').value);
          const paid_date = document.getElementById('tx-date').value || Utils.formatDate(new Date(), 'YYYY-MM-DD');
          const payment_method = document.getElementById('tx-method').value || null;
          const reference = (document.getElementById('tx-ref').value || '').trim();
          const notes = (document.getElementById('tx-notes').value || '').trim();

          if (!amount || amount <= 0) {
            navigationManager.showError('Le montant du versement doit être > 0');
            return;
          }
          if (amount - remaining > 1e-6) {
            navigationManager.showError('Le versement dépasse le montant restant');
            return;
          }

          try {
            await API.createPaymentTransaction({ payment_id: paymentId, amount, payment_method, paid_date, reference, notes });
            navigationManager.showSuccess('Versement ajouté');
            modalManager.close();
            this.loadData();
            document.dispatchEvent(new Event('paymentsUpdated'));
          } catch (e) {
            console.error('Erreur ajout versement:', e);
            navigationManager.showError('Erreur lors de l\'ajout du versement');
          }
        }
      });
    } catch (error) {
      console.error('Erreur chargement détails paiement:', error);
      navigationManager.showError('Erreur lors du chargement des détails du paiement');
    }
  }

  // Rapport imprimable des paiements actuels (selon filtres en cours)
  async printPaymentsReport() {
    try {
      let payments;
      if (this.currentClassId) {
        payments = await this.getPaymentsByClass(this.currentClassId);
      } else {
        payments = await this.getAllPayments(this.currentSchoolYearId);
      }
      if (this.currentStatus) {
        payments = payments.filter(p => p.status === this.currentStatus);
      }
      if (!payments || payments.length === 0) {
        navigationManager.showError('Aucun paiement à imprimer');
        return;
      }
      const rows = payments.map(p => `
        <tr>
          <td>${Utils.formatName(p.first_name, p.last_name)}</td>
          <td>${p.class_name}</td>
          <td>${this.getPaymentTypeLabel(p.payment_type)}</td>
          <td>${Utils.formatCurrency(p.amount)}</td>
          <td>${Utils.formatDate(p.due_date)}</td>
          <td>${this.getStatusLabel(p.status)}</td>
          <td>${p.paid_date ? Utils.formatDate(p.paid_date) : '-'}</td>
        </tr>
      `).join('');
      const html = `
        <html>
          <head>
            <meta charset="utf-8" />
            <title>Rapport des paiements</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              h2 { margin-bottom: 10px; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #ccc; padding: 6px 8px; font-size: 12px; }
              th { background: #f2f2f2; }
            </style>
          </head>
          <body>
            <h2>Rapport des paiements</h2>
            <table>
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Classe</th>
                  <th>Type</th>
                  <th>Montant</th>
                  <th>Échéance</th>
                  <th>Statut</th>
                  <th>Date de paiement</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
              </tbody>
            </table>
            <script>window.onload = () => window.print();</script>
          </body>
        </html>`;
      const win = window.open('', '_blank');
      if (!win) {
        navigationManager.showError('Impossible d\'ouvrir la fenêtre d\'impression');
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
    } catch (e) {
      console.error('Erreur impression rapport paiements:', e);
      navigationManager.showError('Erreur lors de la génération du rapport');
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
