// Gestionnaire des enseignants
class TeacherManager {
  constructor() {
    this.table = document.getElementById('teachers-table');
    this.addBtn = document.getElementById('add-teacher-btn');
    this.init();
  }

  init() {
    // Événement pour le bouton d'ajout
    this.addBtn.addEventListener('click', () => {
      this.showAddForm();
    });

    // Écouter les changements de page
    document.addEventListener('pageChanged', (e) => {
      if (e.detail.page === 'teachers') {
        this.loadData();
      }
    });

    // Écouter les changements d'année scolaire
    document.addEventListener('schoolYearChanged', () => {
      this.loadData();
    });
  }

  async loadData() {
    try {
      const teachers = await API.query(`
        SELECT t.*, 
               GROUP_CONCAT(DISTINCT c.level || ' - ' || c.name) as classes
        FROM teachers t
        LEFT JOIN teacher_classes tc ON t.id = tc.teacher_id
        LEFT JOIN classes c ON tc.class_id = c.id
        WHERE t.is_active = TRUE
        GROUP BY t.id
        ORDER BY t.last_name, t.first_name
      `);
      
      this.renderTable(teachers);
    } catch (error) {
      console.error('Erreur lors du chargement des enseignants:', error);
      navigationManager.showError('Impossible de charger les enseignants');
    }
  }

  renderTable(teachers) {
    const tbody = this.table.querySelector('tbody');
    
    if (teachers.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Aucun enseignant trouvé</td></tr>';
      return;
    }

    tbody.innerHTML = teachers.map(teacher => `
      <tr>
        <td>
          <div class="d-flex align-items-center">
            <div class="teacher-avatar me-2">
              <i class="fas fa-user-tie"></i>
            </div>
            <div>
              <strong>${teacher.last_name}</strong>
            </div>
          </div>
        </td>
        <td>${teacher.first_name}</td>
        <td>
          <span class="badge badge-info">${teacher.subject || 'Non spécifié'}</span>
        </td>
        <td>
          ${teacher.email || '<span class="text-muted">Non renseigné</span>'}
        </td>
        <td>
          ${teacher.phone || '<span class="text-muted">Non renseigné</span>'}
        </td>
        <td>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-primary" onclick="teacherManager.viewTeacher(${teacher.id})" title="Voir les détails">
              <i class="fas fa-eye"></i>
            </button>
            <button class="btn btn-sm btn-secondary" onclick="teacherManager.showEditForm(${teacher.id})" title="Modifier">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn btn-sm btn-info" onclick="teacherManager.manageClasses(${teacher.id})" title="Gérer les classes">
              <i class="fas fa-chalkboard"></i>
            </button>
            <button class="btn btn-sm btn-danger" onclick="teacherManager.deleteTeacher(${teacher.id})" title="Supprimer">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  showAddForm() {
    const content = `
      <form id="teacher-form">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label class="form-label" for="teacher-first-name">Prénom *</label>
            <input type="text" id="teacher-first-name" class="form-input" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="teacher-last-name">Nom *</label>
            <input type="text" id="teacher-last-name" class="form-input" required>
          </div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="teacher-subject">Matière enseignée</label>
          <select id="teacher-subject" class="form-select">
            <option value="">Sélectionner une matière</option>
            <option value="Mathématiques">Mathématiques</option>
            <option value="Français">Français</option>
            <option value="Anglais">Anglais</option>
            <option value="Histoire-Géographie">Histoire-Géographie</option>
            <option value="Sciences">Sciences</option>
            <option value="Physique-Chimie">Physique-Chimie</option>
            <option value="SVT">SVT</option>
            <option value="EPS">EPS</option>
            <option value="Arts Plastiques">Arts Plastiques</option>
            <option value="Musique">Musique</option>
            <option value="Technologie">Technologie</option>
            <option value="Philosophie">Philosophie</option>
            <option value="Autre">Autre</option>
          </select>
        </div>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label class="form-label" for="teacher-email">Email</label>
            <input type="email" id="teacher-email" class="form-input">
          </div>
          
          <div class="form-group">
            <label class="form-label" for="teacher-phone">Téléphone</label>
            <input type="tel" id="teacher-phone" class="form-input">
          </div>
        </div>
      </form>
    `;

    modalManager.open('Nouvel enseignant', content, {
      onSave: () => this.saveTeacher(),
      saveText: 'Créer'
    });
  }

  showEditForm(teacherId) {
    API.query('SELECT * FROM teachers WHERE id = ?', [teacherId])
      .then(teachers => {
        if (teachers.length > 0) {
          const teacher = teachers[0];
          const content = `
            <form id="teacher-form">
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div class="form-group">
                  <label class="form-label" for="teacher-first-name">Prénom *</label>
                  <input type="text" id="teacher-first-name" class="form-input" value="${teacher.first_name || ''}" required>
                </div>
                
                <div class="form-group">
                  <label class="form-label" for="teacher-last-name">Nom *</label>
                  <input type="text" id="teacher-last-name" class="form-input" value="${teacher.last_name || ''}" required>
                </div>
              </div>
              
              <div class="form-group">
                <label class="form-label" for="teacher-subject">Matière enseignée</label>
                <select id="teacher-subject" class="form-select">
                  <option value="">Sélectionner une matière</option>
                  <option value="Mathématiques" ${teacher.subject === 'Mathématiques' ? 'selected' : ''}>Mathématiques</option>
                  <option value="Français" ${teacher.subject === 'Français' ? 'selected' : ''}>Français</option>
                  <option value="Anglais" ${teacher.subject === 'Anglais' ? 'selected' : ''}>Anglais</option>
                  <option value="Histoire-Géographie" ${teacher.subject === 'Histoire-Géographie' ? 'selected' : ''}>Histoire-Géographie</option>
                  <option value="Sciences" ${teacher.subject === 'Sciences' ? 'selected' : ''}>Sciences</option>
                  <option value="Physique-Chimie" ${teacher.subject === 'Physique-Chimie' ? 'selected' : ''}>Physique-Chimie</option>
                  <option value="SVT" ${teacher.subject === 'SVT' ? 'selected' : ''}>SVT</option>
                  <option value="EPS" ${teacher.subject === 'EPS' ? 'selected' : ''}>EPS</option>
                  <option value="Arts Plastiques" ${teacher.subject === 'Arts Plastiques' ? 'selected' : ''}>Arts Plastiques</option>
                  <option value="Musique" ${teacher.subject === 'Musique' ? 'selected' : ''}>Musique</option>
                  <option value="Technologie" ${teacher.subject === 'Technologie' ? 'selected' : ''}>Technologie</option>
                  <option value="Philosophie" ${teacher.subject === 'Philosophie' ? 'selected' : ''}>Philosophie</option>
                  <option value="Autre" ${teacher.subject === 'Autre' ? 'selected' : ''}>Autre</option>
                </select>
              </div>
              
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div class="form-group">
                  <label class="form-label" for="teacher-email">Email</label>
                  <input type="email" id="teacher-email" class="form-input" value="${teacher.email || ''}">
                </div>
                
                <div class="form-group">
                  <label class="form-label" for="teacher-phone">Téléphone</label>
                  <input type="tel" id="teacher-phone" class="form-input" value="${teacher.phone || ''}">
                </div>
              </div>
            </form>
          `;

          modalManager.open('Modifier l\'enseignant', content, {
            onSave: () => this.saveTeacher(teacherId),
            saveText: 'Modifier'
          });
        }
      })
      .catch(error => {
        console.error('Erreur lors du chargement de l\'enseignant:', error);
        navigationManager.showError('Impossible de charger l\'enseignant');
      });
  }

  async saveTeacher(id) {
    const form = document.getElementById('teacher-form');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = {
      first_name: document.getElementById('teacher-first-name').value.trim(),
      last_name: document.getElementById('teacher-last-name').value.trim(),
      subject: document.getElementById('teacher-subject').value,
      email: document.getElementById('teacher-email').value.trim(),
      phone: document.getElementById('teacher-phone').value.trim()
    };

    // Validation
    if (!formData.first_name || !formData.last_name) {
      navigationManager.showError('Le prénom et le nom sont obligatoires');
      return;
    }

    if (formData.email && !Utils.isValidEmail(formData.email)) {
      navigationManager.showError('L\'adresse email n\'est pas valide');
      return;
    }

    if (formData.phone && !Utils.isValidPhone(formData.phone)) {
      navigationManager.showError('Le numéro de téléphone n\'est pas valide');
      return;
    }

    try {
      if (id) {
        // Mise à jour
        await API.query(
          'UPDATE teachers SET first_name = ?, last_name = ?, subject = ?, email = ?, phone = ? WHERE id = ?',
          [formData.first_name, formData.last_name, formData.subject, formData.email, formData.phone, id]
        );
        navigationManager.showSuccess('Enseignant modifié avec succès');
      } else {
        // Création
        await API.query(
          'INSERT INTO teachers (first_name, last_name, subject, email, phone) VALUES (?, ?, ?, ?, ?)',
          [formData.first_name, formData.last_name, formData.subject, formData.email, formData.phone]
        );
        navigationManager.showSuccess('Enseignant créé avec succès');
      }

      modalManager.close();
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      
      if (error.message.includes('Duplicate entry')) {
        navigationManager.showError('Un enseignant avec cet email existe déjà');
      } else {
        navigationManager.showError('Erreur lors de la sauvegarde de l\'enseignant');
      }
    }
  }

  async deleteTeacher(teacherId) {
    const confirmed = await Utils.confirmDelete('cet enseignant');
    if (!confirmed) return;

    try {
      // Vérifier s'il y a des classes assignées à cet enseignant
      const classes = await API.query('SELECT COUNT(*) as count FROM teacher_classes WHERE teacher_id = ?', [teacherId]);
      
      if (classes[0].count > 0) {
        navigationManager.showError('Impossible de supprimer un enseignant assigné à des classes');
        return;
      }

      // Désactiver l'enseignant au lieu de le supprimer
      await API.query('UPDATE teachers SET is_active = FALSE WHERE id = ?', [teacherId]);
      navigationManager.showSuccess('Enseignant supprimé avec succès');
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      navigationManager.showError('Erreur lors de la suppression de l\'enseignant');
    }
  }

  async viewTeacher(teacherId) {
    try {
      const teachers = await API.query(`
        SELECT t.*, 
               GROUP_CONCAT(DISTINCT c.level || ' - ' || c.name || ' (' || sy.name || ')') as classes
        FROM teachers t
        LEFT JOIN teacher_classes tc ON t.id = tc.teacher_id
        LEFT JOIN classes c ON tc.class_id = c.id
        LEFT JOIN school_years sy ON c.school_year_id = sy.id
        WHERE t.id = ?
        GROUP BY t.id
      `, [teacherId]);

      if (teachers.length === 0) {
        navigationManager.showError('Enseignant introuvable');
        return;
      }

      const teacher = teachers[0];
      const content = `
        <div class="teacher-profile">
          <div class="d-flex align-items-center mb-4">
            <div class="teacher-avatar-large me-3">
              <i class="fas fa-user-tie"></i>
            </div>
            <div>
              <h3>${Utils.formatName(teacher.first_name, teacher.last_name)}</h3>
              <p class="text-muted">${teacher.subject || 'Matière non spécifiée'}</p>
            </div>
          </div>
          
          <div class="row">
            <div class="col-md-6">
              <h5>Informations personnelles</h5>
              <table class="table table-sm">
                <tr><td><strong>Prénom:</strong></td><td>${teacher.first_name}</td></tr>
                <tr><td><strong>Nom:</strong></td><td>${teacher.last_name}</td></tr>
                <tr><td><strong>Matière:</strong></td><td>${teacher.subject || 'Non spécifiée'}</td></tr>
                <tr><td><strong>Email:</strong></td><td>${teacher.email || 'Non renseigné'}</td></tr>
                <tr><td><strong>Téléphone:</strong></td><td>${teacher.phone || 'Non renseigné'}</td></tr>
              </table>
            </div>
            
            <div class="col-md-6">
              <h5>Classes assignées</h5>
              <div class="classes-list">
                ${teacher.classes ? teacher.classes.split(', ').map(cls => `
                  <span class="badge badge-info me-2 mb-2">${cls}</span>
                `).join('') : '<p class="text-muted">Aucune classe assignée</p>'}
              </div>
            </div>
          </div>
        </div>
      `;

      modalManager.open('Détails de l\'enseignant', content, {
        hideSave: true,
        cancelText: 'Fermer'
      });

    } catch (error) {
      console.error('Erreur lors du chargement des détails:', error);
      navigationManager.showError('Erreur lors du chargement des détails de l\'enseignant');
    }
  }

  async manageClasses(teacherId) {
    try {
      // Récupérer l'enseignant
      const teachers = await API.query('SELECT * FROM teachers WHERE id = ?', [teacherId]);
      if (teachers.length === 0) {
        navigationManager.showError('Enseignant introuvable');
        return;
      }

      const teacher = teachers[0];

      // Récupérer toutes les classes de l'année scolaire actuelle
      const allClasses = await API.getClasses(navigationManager.getCurrentSchoolYearId());

      // Récupérer les classes assignées à cet enseignant
      const assignedClasses = await API.query(`
        SELECT tc.class_id, c.name, c.level, tc.subject
        FROM teacher_classes tc
        JOIN classes c ON tc.class_id = c.id
        WHERE tc.teacher_id = ? AND c.school_year_id = ?
      `, [teacherId, navigationManager.getCurrentSchoolYearId()]);

      const assignedClassIds = assignedClasses.map(ac => ac.class_id);

      const content = `
        <h5>Gérer les classes de ${Utils.formatName(teacher.first_name, teacher.last_name)}</h5>
        <p class="text-muted">Sélectionnez les classes à assigner à cet enseignant</p>
        
        <div class="form-group">
          <label class="form-label">Classes disponibles</label>
          <div class="classes-selection">
            ${allClasses.map(cls => `
              <div class="form-check">
                <input class="form-check-input" type="checkbox" value="${cls.id}" id="class-${cls.id}" ${assignedClassIds.includes(cls.id) ? 'checked' : ''}>
                <label class="form-check-label" for="class-${cls.id}">
                  <strong>${cls.level} - ${cls.name}</strong>
                  <div class="text-sm text-muted">${assignedClasses.find(ac => ac.class_id === cls.id)?.subject || 'Matière non spécifiée'}</div>
                </label>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      modalManager.open('Gérer les classes', content, {
        onSave: () => this.saveTeacherClasses(teacherId, allClasses),
        saveText: 'Enregistrer'
      });

    } catch (error) {
      console.error('Erreur lors du chargement des classes:', error);
      navigationManager.showError('Erreur lors du chargement des classes');
    }
  }

  async saveTeacherClasses(teacherId, allClasses) {
    try {
      const selectedClasses = document.querySelectorAll('.classes-selection input[type="checkbox"]:checked');
      const selectedClassIds = Array.from(selectedClasses).map(input => parseInt(input.value));

      // Supprimer toutes les assignations existantes pour cet enseignant
      await API.query('DELETE FROM teacher_classes WHERE teacher_id = ?', [teacherId]);

      // Ajouter les nouvelles assignations
      if (selectedClassIds.length > 0) {
        const queries = selectedClassIds.map(classId => ({
          sql: 'INSERT INTO teacher_classes (teacher_id, class_id, subject) VALUES (?, ?, ?)',
          params: [teacherId, classId, 'Matière principale'] // Par défaut
        }));

        await API.transaction(queries);
      }

      navigationManager.showSuccess('Classes assignées avec succès');
      modalManager.close();
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la sauvegarde des classes:', error);
      navigationManager.showError('Erreur lors de la sauvegarde des classes');
    }
  }
}

// Instance globale
const teacherManager = new TeacherManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TeacherManager;
} else {
  window.TeacherManager = TeacherManager;
  window.teacherManager = teacherManager;
}
