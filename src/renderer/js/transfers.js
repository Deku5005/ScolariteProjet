// Gestionnaire des transferts
class TransferManager {
  constructor() {
    this.table = document.getElementById('transfers-table');
    this.transferStudentBtn = document.getElementById('transfer-student-btn');
    this.transferClassBtn = document.getElementById('transfer-class-btn');
    this.currentSchoolYearId = null;
    this.init();
  }

  init() {
    // Événements pour les boutons de transfert
    this.transferStudentBtn.addEventListener('click', () => {
      this.showStudentTransferForm();
    });

    this.transferClassBtn.addEventListener('click', () => {
      this.showClassTransferForm();
    });

    // Écouter les changements de page
    document.addEventListener('pageChanged', (e) => {
      if (e.detail.page === 'transfers') {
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
      const transfers = await this.getTransfers(this.currentSchoolYearId);
      this.renderTable(transfers);
    } catch (error) {
      console.error('Erreur lors du chargement des transferts:', error);
      navigationManager.showError('Impossible de charger les transferts');
    }
  }

  async getTransfers(schoolYearId) {
    const sql = `
      SELECT st.*, 
             s.first_name, s.last_name,
             c1.name as from_class_name, c1.level as from_level,
             c2.name as to_class_name, c2.level as to_level,
             sy1.name as from_school_year,
             sy2.name as to_school_year
      FROM student_transfers st
      JOIN students s ON st.student_id = s.id
      JOIN classes c1 ON st.from_class_id = c1.id
      JOIN classes c2 ON st.to_class_id = c2.id
      JOIN school_years sy1 ON c1.school_year_id = sy1.id
      JOIN school_years sy2 ON c2.school_year_id = sy2.id
      WHERE sy1.id = ? OR sy2.id = ?
      ORDER BY st.transfer_date DESC, s.last_name, s.first_name
    `;
    return await API.query(sql, [schoolYearId, schoolYearId]);
  }

  renderTable(transfers) {
    const tbody = this.table.querySelector('tbody');
    
    if (transfers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Aucun transfert trouvé</td></tr>';
      return;
    }

    tbody.innerHTML = transfers.map(transfer => `
      <tr>
        <td>
          <div class="d-flex align-items-center">
            <div class="student-avatar me-2">
              <i class="fas fa-user"></i>
            </div>
            <div>
              <strong>${Utils.formatName(transfer.first_name, transfer.last_name)}</strong>
            </div>
          </div>
        </td>
        <td>
          <div>
            <span class="badge badge-info">${transfer.from_level}</span>
            <div class="text-sm">${transfer.from_class_name}</div>
            <div class="text-sm text-muted">${transfer.from_school_year}</div>
          </div>
        </td>
        <td>
          <div>
            <span class="badge badge-success">${transfer.to_level}</span>
            <div class="text-sm">${transfer.to_class_name}</div>
            <div class="text-sm text-muted">${transfer.to_school_year}</div>
          </div>
        </td>
        <td>${Utils.formatDate(transfer.transfer_date)}</td>
        <td>
          <div class="transfer-reason">
            ${transfer.reason || '<span class="text-muted">Aucun motif</span>'}
          </div>
        </td>
      </tr>
    `).join('');
  }

  renderEmptyTable() {
    const tbody = this.table.querySelector('tbody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Sélectionnez une année scolaire pour voir les transferts</td></tr>';
  }

  showStudentTransferForm() {
    if (!this.currentSchoolYearId) {
      navigationManager.showError('Veuillez sélectionner une année scolaire');
      return;
    }

    const content = `
      <form id="student-transfer-form">
        <div class="form-group">
          <label class="form-label" for="transfer-student">Élève à transférer *</label>
          <select id="transfer-student" class="form-select" required>
            <option value="">Sélectionner un élève</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="transfer-to-class">Classe de destination *</label>
          <select id="transfer-to-class" class="form-select" required>
            <option value="">Sélectionner une classe</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="transfer-date">Date de transfert *</label>
          <input type="date" id="transfer-date" class="form-input" value="${Utils.formatDate(new Date(), 'YYYY-MM-DD')}" required>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="transfer-reason">Motif du transfert</label>
          <textarea id="transfer-reason" class="form-textarea" rows="3" placeholder="Raison du transfert..."></textarea>
        </div>
      </form>
    `;

    modalManager.open('Transfert d\'élève', content, {
      onSave: () => this.processStudentTransfer(),
      saveText: 'Transférer'
    });

    // Charger les élèves et classes
    this.loadStudentsAndClassesForTransfer();
  }

  showClassTransferForm() {
    if (!this.currentSchoolYearId) {
      navigationManager.showError('Veuillez sélectionner une année scolaire');
      return;
    }

    const content = `
      <form id="class-transfer-form">
        <div class="form-group">
          <label class="form-label" for="transfer-from-class">Classe source *</label>
          <select id="transfer-from-class" class="form-select" required>
            <option value="">Sélectionner une classe</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="transfer-to-class-bulk">Classe de destination *</label>
          <select id="transfer-to-class-bulk" class="form-select" required>
            <option value="">Sélectionner une classe</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="transfer-date-bulk">Date de transfert *</label>
          <input type="date" id="transfer-date-bulk" class="form-input" value="${Utils.formatDate(new Date(), 'YYYY-MM-DD')}" required>
        </div>
        
        <div class="form-group">
          <label class="form-label">
            <input type="checkbox" id="select-specific-students">
            Sélectionner des élèves spécifiques
          </label>
          <div class="form-help">Si coché, vous pourrez choisir quels élèves transférer</div>
        </div>
        
        <div id="students-selection" style="display: none;">
          <label class="form-label">Élèves à transférer</label>
          <div id="students-list" class="students-checkbox-list"></div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="transfer-reason-bulk">Motif du transfert</label>
          <textarea id="transfer-reason-bulk" class="form-textarea" rows="3" placeholder="Raison du transfert..."></textarea>
        </div>
      </form>
    `;

    modalManager.open('Transfert de classe', content, {
      onSave: () => this.processClassTransfer(),
      saveText: 'Transférer'
    });

    // Charger les classes
    this.loadClassesForBulkTransfer();
  }

  async loadStudentsAndClassesForTransfer() {
    try {
      // Charger les élèves de l'année scolaire actuelle
      const students = await API.query(`
        SELECT s.*, c.name as class_name, c.level
        FROM students s
        JOIN classes c ON s.class_id = c.id
        WHERE c.school_year_id = ? AND s.is_active = TRUE
        ORDER BY c.level, c.name, s.last_name, s.first_name
      `, [this.currentSchoolYearId]);

      const studentSelect = document.getElementById('transfer-student');
      students.forEach(student => {
        const option = document.createElement('option');
        option.value = student.id;
        option.textContent = `${student.class_name} - ${Utils.formatName(student.first_name, student.last_name)}`;
        option.dataset.classId = student.class_id;
        studentSelect.appendChild(option);
      });

      // Charger toutes les classes (y compris celles d'autres années)
      const allClasses = await API.query(`
        SELECT c.*, sy.name as school_year_name
        FROM classes c
        JOIN school_years sy ON c.school_year_id = sy.id
        ORDER BY sy.start_date DESC, c.level, c.name
      `);

      const classSelect = document.getElementById('transfer-to-class');
      allClasses.forEach(cls => {
        const option = document.createElement('option');
        option.value = cls.id;
        option.textContent = `${cls.school_year_name} - ${cls.level} ${cls.name}`;
        classSelect.appendChild(option);
      });

      // Événement pour masquer la classe actuelle de l'élève
      studentSelect.addEventListener('change', (e) => {
        const selectedOption = e.target.selectedOptions[0];
        if (selectedOption) {
          const currentClassId = selectedOption.dataset.classId;
          // Masquer l'option de la classe actuelle
          classSelect.querySelectorAll('option').forEach(option => {
            if (option.value === currentClassId) {
              option.style.display = 'none';
            } else {
              option.style.display = 'block';
            }
          });
        }
      });

    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
    }
  }

  async loadClassesForBulkTransfer() {
    try {
      // Charger toutes les classes
      const allClasses = await API.query(`
        SELECT c.*, sy.name as school_year_name
        FROM classes c
        JOIN school_years sy ON c.school_year_id = sy.id
        ORDER BY sy.start_date DESC, c.level, c.name
      `);

      const fromClassSelect = document.getElementById('transfer-from-class');
      const toClassSelect = document.getElementById('transfer-to-class-bulk');

      allClasses.forEach(cls => {
        const optionText = `${cls.school_year_name} - ${cls.level} ${cls.name}`;
        
        // Pour la classe source, seulement les classes de l'année actuelle
        if (cls.school_year_id == this.currentSchoolYearId) {
          const fromOption = document.createElement('option');
          fromOption.value = cls.id;
          fromOption.textContent = optionText;
          fromClassSelect.appendChild(fromOption);
        }
        
        // Pour la classe de destination, toutes les classes
        const toOption = document.createElement('option');
        toOption.value = cls.id;
        toOption.textContent = optionText;
        toClassSelect.appendChild(toOption);
      });

      // Événement pour charger les élèves de la classe sélectionnée
      fromClassSelect.addEventListener('change', (e) => {
        this.loadStudentsForBulkTransfer(e.target.value);
      });

      // Événement pour la sélection d'élèves spécifiques
      document.getElementById('select-specific-students').addEventListener('change', (e) => {
        const studentsSelection = document.getElementById('students-selection');
        studentsSelection.style.display = e.target.checked ? 'block' : 'none';
      });

    } catch (error) {
      console.error('Erreur lors du chargement des classes:', error);
    }
  }

  async loadStudentsForBulkTransfer(classId) {
    if (!classId) return;

    try {
      const students = await API.getStudents(classId);
      const studentsList = document.getElementById('students-list');
      
      studentsList.innerHTML = students.map(student => `
        <div class="form-check">
          <input class="form-check-input" type="checkbox" value="${student.id}" id="student-${student.id}" checked>
          <label class="form-check-label" for="student-${student.id}">
            ${Utils.formatName(student.first_name, student.last_name)}
          </label>
        </div>
      `).join('');

    } catch (error) {
      console.error('Erreur lors du chargement des élèves:', error);
    }
  }

  async processStudentTransfer() {
    const form = document.getElementById('student-transfer-form');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const studentId = document.getElementById('transfer-student').value;
    const toClassId = document.getElementById('transfer-to-class').value;
    const transferDate = document.getElementById('transfer-date').value;
    const reason = document.getElementById('transfer-reason').value.trim();

    if (!studentId || !toClassId) {
      navigationManager.showError('Veuillez sélectionner un élève et une classe de destination');
      return;
    }

    try {
      await API.transferStudent({
        student_id: studentId,
        to_class_id: toClassId,
        transfer_date: transferDate,
        reason: reason
      });

      navigationManager.showSuccess('Élève transféré avec succès');
      modalManager.close();
      this.loadData();

      // Recharger les données des autres modules
      const event = new CustomEvent('schoolYearChanged', {
        detail: { schoolYearId: this.currentSchoolYearId }
      });
      document.dispatchEvent(event);

    } catch (error) {
      console.error('Erreur lors du transfert:', error);
      navigationManager.showError('Erreur lors du transfert de l\'élève');
    }
  }

  async processClassTransfer() {
    const form = document.getElementById('class-transfer-form');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const fromClassId = document.getElementById('transfer-from-class').value;
    const toClassId = document.getElementById('transfer-to-class-bulk').value;
    const transferDate = document.getElementById('transfer-date-bulk').value;
    const reason = document.getElementById('transfer-reason-bulk').value.trim();
    const selectSpecific = document.getElementById('select-specific-students').checked;

    if (!fromClassId || !toClassId) {
      navigationManager.showError('Veuillez sélectionner les classes source et de destination');
      return;
    }

    if (fromClassId === toClassId) {
      navigationManager.showError('La classe source et la classe de destination ne peuvent pas être identiques');
      return;
    }

    try {
      let studentIds = [];

      if (selectSpecific) {
        // Récupérer les élèves sélectionnés
        const selectedStudents = document.querySelectorAll('#students-list input[type="checkbox"]:checked');
        studentIds = Array.from(selectedStudents).map(input => parseInt(input.value));
        
        if (studentIds.length === 0) {
          navigationManager.showError('Veuillez sélectionner au moins un élève');
          return;
        }
      }

      await API.transferClass({
        from_class_id: fromClassId,
        to_class_id: toClassId,
        transfer_date: transferDate,
        reason: reason,
        student_ids: studentIds.length > 0 ? studentIds : undefined
      });

      const message = selectSpecific 
        ? `${studentIds.length} élève(s) transféré(s) avec succès`
        : 'Classe transférée avec succès';
      
      navigationManager.showSuccess(message);
      modalManager.close();
      this.loadData();

      // Recharger les données des autres modules
      const event = new CustomEvent('schoolYearChanged', {
        detail: { schoolYearId: this.currentSchoolYearId }
      });
      document.dispatchEvent(event);

    } catch (error) {
      console.error('Erreur lors du transfert:', error);
      navigationManager.showError('Erreur lors du transfert de classe');
    }
  }

  // Méthode pour transférer automatiquement une classe vers l'année suivante
  async promoteClass(classId, currentYearId) {
    try {
      // Récupérer l'année suivante
      const nextYear = await API.query(`
        SELECT * FROM school_years 
        WHERE start_date > (SELECT end_date FROM school_years WHERE id = ?)
        ORDER BY start_date ASC
        LIMIT 1
      `, [currentYearId]);

      if (nextYear.length === 0) {
        navigationManager.showError('Aucune année scolaire suivante trouvée');
        return;
      }

      // Récupérer la classe actuelle
      const currentClass = await API.query('SELECT * FROM classes WHERE id = ?', [classId]);
      if (currentClass.length === 0) {
        navigationManager.showError('Classe introuvable');
        return;
      }

      // Créer la classe équivalente dans l'année suivante
      const newClassData = {
        name: currentClass[0].name,
        level: currentClass[0].level,
        school_year_id: nextYear[0].id,
        tuition_fee: currentClass[0].tuition_fee,
        supplies_fee: currentClass[0].supplies_fee,
        canteen_fee: currentClass[0].canteen_fee,
        max_students: currentClass[0].max_students
      };

      const newClassId = await API.createClass(newClassData);

      // Transférer tous les élèves actifs de la classe
      await API.transferClass({
        from_class_id: classId,
        to_class_id: newClassId,
        transfer_date: Utils.formatDate(new Date(), 'YYYY-MM-DD'),
        reason: 'Passage en classe supérieure'
      });

      navigationManager.showSuccess(`Classe ${currentClass[0].name} promue vers l'année ${nextYear[0].name}`);
      
      // Recharger les données
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la promotion:', error);
      navigationManager.showError('Erreur lors de la promotion de la classe');
    }
  }
}

// Instance globale
const transferManager = new TransferManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TransferManager;
} else {
  window.TransferManager = TransferManager;
  window.transferManager = transferManager;
}
