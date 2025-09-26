// Gestionnaire des années scolaires
class SchoolYearManager {
  constructor() {
    this.table = document.getElementById('school-years-table');
    this.addBtn = document.getElementById('add-school-year-btn');
    this.init();
  }

  init() {
    // Événement pour le bouton d'ajout
    this.addBtn.addEventListener('click', () => {
      this.showAddForm();
    });

    // Écouter les changements de page
    document.addEventListener('pageChanged', (e) => {
      if (e.detail.page === 'school-years') {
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
      const schoolYears = await API.getSchoolYears();
      this.renderTable(schoolYears);
    } catch (error) {
      console.error('Erreur lors du chargement des années scolaires:', error);
      navigationManager.showError('Impossible de charger les années scolaires');
    }
  }

  renderTable(schoolYears) {
    const tbody = this.table.querySelector('tbody');
    
    if (schoolYears.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Aucune année scolaire trouvée</td></tr>';
      return;
    }

    tbody.innerHTML = schoolYears.map(year => `
      <tr>
        <td>
          <strong>${year.name}</strong>
          ${year.is_active ? '<span class="badge badge-success ml-2">Active</span>' : ''}
        </td>
        <td>
          <div class="text-sm">
            <div>Du ${Utils.formatDate(year.start_date)}</div>
            <div>Au ${Utils.formatDate(year.end_date)}</div>
          </div>
        </td>
        <td>
          <span class="badge ${year.is_active ? 'badge-success' : 'badge-secondary'}">
            ${year.is_active ? 'Active' : 'Inactive'}
          </span>
        </td>
        <td>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-secondary" onclick="schoolYearManager.showEditForm(${year.id})" title="Modifier">
              <i class="fas fa-edit"></i>
            </button>
            ${!year.is_active ? `
              <button class="btn btn-sm btn-danger" onclick="schoolYearManager.deleteYear(${year.id})" title="Supprimer">
                <i class="fas fa-trash"></i>
              </button>
            ` : ''}
            ${!year.is_active ? `
              <button class="btn btn-sm btn-success" onclick="schoolYearManager.activateYear(${year.id})" title="Activer">
                <i class="fas fa-check"></i>
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `).join('');
  }

  showAddForm() {
    modalManager.createSchoolYearForm();
    
    // Redéfinir la méthode de sauvegarde
    modalManager.saveSchoolYear = (id) => this.saveSchoolYear(id);
  }

  showEditForm(yearId) {
    API.query('SELECT * FROM school_years WHERE id = ?', [yearId])
      .then(years => {
        if (years.length > 0) {
          modalManager.createSchoolYearForm(years[0]);
          modalManager.saveSchoolYear = (id) => this.saveSchoolYear(id);
        }
      })
      .catch(error => {
        console.error('Erreur lors du chargement de l\'année scolaire:', error);
        navigationManager.showError('Impossible de charger l\'année scolaire');
      });
  }

  async saveSchoolYear(id) {
    const form = document.getElementById('school-year-form');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = {
      name: document.getElementById('year-name').value.trim(),
      start_date: document.getElementById('start-date').value,
      end_date: document.getElementById('end-date').value,
      is_active: document.getElementById('is-active').checked
    };

    // Validation des dates
    if (new Date(formData.start_date) >= new Date(formData.end_date)) {
      navigationManager.showError('La date de début doit être antérieure à la date de fin');
      return;
    }

    // Validation du nom
    if (!formData.name) {
      navigationManager.showError('Le nom de l\'année scolaire est obligatoire');
      return;
    }

    try {
      if (id) {
        // Mise à jour
        await API.query(
          'UPDATE school_years SET name = ?, start_date = ?, end_date = ?, is_active = ? WHERE id = ?',
          [formData.name, formData.start_date, formData.end_date, formData.is_active, id]
        );
        navigationManager.showSuccess('Année scolaire modifiée avec succès');
      } else {
        // Création
        await API.createSchoolYear(formData);
        navigationManager.showSuccess('Année scolaire créée avec succès');
      }

      modalManager.close();
      this.loadData();
      
      // Recharger le sélecteur d'année scolaire si nécessaire
      if (formData.is_active) {
        navigationManager.initSchoolYearSelector();
      }

    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      
      if (error.message.includes('Duplicate entry')) {
        navigationManager.showError('Une année scolaire avec ce nom existe déjà');
      } else {
        navigationManager.showError('Erreur lors de la sauvegarde de l\'année scolaire');
      }
    }
  }

  async deleteYear(yearId) {
    const confirmed = await Utils.confirmDelete('cette année scolaire');
    if (!confirmed) return;

    try {
      // Vérifier s'il y a des classes dans cette année
      const classes = await API.query('SELECT COUNT(*) as count FROM classes WHERE school_year_id = ?', [yearId]);
      
      if (classes[0].count > 0) {
        navigationManager.showError('Impossible de supprimer une année scolaire contenant des classes');
        return;
      }

      await API.query('DELETE FROM school_years WHERE id = ?', [yearId]);
      navigationManager.showSuccess('Année scolaire supprimée avec succès');
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      navigationManager.showError('Erreur lors de la suppression de l\'année scolaire');
    }
  }

  async activateYear(yearId) {
    try {
      // Désactiver toutes les années
      await API.query('UPDATE school_years SET is_active = FALSE');
      
      // Activer l'année sélectionnée
      await API.query('UPDATE school_years SET is_active = TRUE WHERE id = ?', [yearId]);
      
      navigationManager.showSuccess('Année scolaire activée avec succès');
      this.loadData();
      
      // Recharger le sélecteur d'année scolaire
      navigationManager.initSchoolYearSelector();

    } catch (error) {
      console.error('Erreur lors de l\'activation:', error);
      navigationManager.showError('Erreur lors de l\'activation de l\'année scolaire');
    }
  }

  // Méthode pour obtenir l'année scolaire active
  async getActiveSchoolYear() {
    try {
      const years = await API.query('SELECT * FROM school_years WHERE is_active = TRUE LIMIT 1');
      return years.length > 0 ? years[0] : null;
    } catch (error) {
      console.error('Erreur lors de la récupération de l\'année active:', error);
      return null;
    }
  }

  // Méthode pour créer une nouvelle année basée sur l'année précédente
  async createNextYear(currentYearId) {
    try {
      const currentYear = await API.query('SELECT * FROM school_years WHERE id = ?', [currentYearId]);
      if (currentYear.length === 0) {
        throw new Error('Année scolaire introuvable');
      }

      const current = currentYear[0];
      const currentStartYear = new Date(current.start_date).getFullYear();
      const currentEndYear = new Date(current.end_date).getFullYear();
      
      const nextStartYear = currentStartYear + 1;
      const nextEndYear = currentEndYear + 1;
      
      const nextYearData = {
        name: `${nextStartYear}-${nextEndYear}`,
        start_date: `${nextStartYear}-09-01`,
        end_date: `${nextEndYear}-08-31`,
        is_active: false
      };

      const newYearId = await API.createSchoolYear(nextYearData);
      navigationManager.showSuccess('Nouvelle année scolaire créée avec succès');
      
      this.loadData();
      return newYearId;

    } catch (error) {
      console.error('Erreur lors de la création de l\'année suivante:', error);
      navigationManager.showError('Erreur lors de la création de l\'année suivante');
    }
  }

  // Méthode pour dupliquer une année scolaire avec ses classes
  async duplicateYear(yearId) {
    try {
      const year = await API.query('SELECT * FROM school_years WHERE id = ?', [yearId]);
      if (year.length === 0) {
        throw new Error('Année scolaire introuvable');
      }

      const originalYear = year[0];
      const originalStartYear = new Date(originalYear.start_date).getFullYear();
      const originalEndYear = new Date(originalYear.end_date).getFullYear();
      
      const newStartYear = originalStartYear + 1;
      const newEndYear = originalEndYear + 1;
      
      const newYearData = {
        name: `${newStartYear}-${newEndYear}`,
        start_date: `${newStartYear}-09-01`,
        end_date: `${newEndYear}-08-31`,
        is_active: false
      };

      // Créer la nouvelle année
      const newYearId = await API.createSchoolYear(newYearData);
      
      // Récupérer les classes de l'année originale
      const classes = await API.query('SELECT * FROM classes WHERE school_year_id = ?', [yearId]);
      
      // Créer les classes pour la nouvelle année
      for (const cls of classes) {
        await API.createClass({
          name: cls.name,
          level: cls.level,
          school_year_id: newYearId,
          tuition_fee: cls.tuition_fee,
          supplies_fee: cls.supplies_fee,
          canteen_fee: cls.canteen_fee,
          max_students: cls.max_students
        });
      }

      navigationManager.showSuccess(`Année scolaire ${newYearData.name} créée avec ${classes.length} classes`);
      this.loadData();

    } catch (error) {
      console.error('Erreur lors de la duplication:', error);
      navigationManager.showError('Erreur lors de la duplication de l\'année scolaire');
    }
  }
}

// Instance globale
const schoolYearManager = new SchoolYearManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SchoolYearManager;
} else {
  window.SchoolYearManager = SchoolYearManager;
  window.schoolYearManager = schoolYearManager;
}
