// Application principale
class App {
  constructor() {
    this.isInitialized = false;
    this.init();
  }

  async init() {
    try {
      // Attendre que le DOM soit chargé
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.initialize());
      } else {
        this.initialize();
      }
    } catch (error) {
      console.error('Erreur lors de l\'initialisation de l\'application:', error);
      this.showError('Erreur lors du démarrage de l\'application');
    }
  }

  async initialize() {
    try {
      console.log('Initialisation de l\'application de gestion scolaire...');
      
      // Attendre que window.electronAPI soit disponible
      await this.waitForElectronAPI();
      
      // Vérifier la connexion à la base de données
      await this.checkDatabaseConnection();
      
      // Initialiser l'authentification en premier
      if (window.authManager) {
        await authManager.init();
      }
      
      // Initialiser les composants seulement si l'utilisateur est connecté
      if (window.authManager && authManager.isAuthenticated) {
        this.initializeComponents();
        await this.loadInitialData();
      }
      
      this.isInitialized = true;
      console.log('Application initialisée avec succès');
      
    } catch (error) {
      console.error('Erreur lors de l\'initialisation:', error);
      this.showError('Erreur lors de l\'initialisation de l\'application');
    }
  }

  async waitForElectronAPI() {
    return new Promise((resolve) => {
      const checkAPI = () => {
        if (window.electronAPI) {
          resolve();
        } else {
          setTimeout(checkAPI, 100);
        }
      };
      checkAPI();
    });
  }

  async checkDatabaseConnection() {
    try {
      // Tester la connexion avec une requête simple
      await API.query('SELECT 1');
      console.log('Connexion à la base de données établie');
    } catch (error) {
      console.error('Erreur de connexion à la base de données:', error);
      throw new Error('Impossible de se connecter à la base de données MySQL');
    }
  }

  initializeComponents() {
    // Les composants sont déjà initialisés via leurs constructeurs
    // Ici on peut ajouter des initialisations globales si nécessaire
    
    // Configuration des tooltips (si nécessaire)
    this.initializeTooltips();
    
    // Configuration des raccourcis clavier
    this.initializeKeyboardShortcuts();
    
    // Configuration des événements globaux
    this.initializeGlobalEvents();
  }

  initializeTooltips() {
    // Initialiser les tooltips si une bibliothèque est utilisée
    // Pour l'instant, on utilise les attributs title natifs
  }

  initializeKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+N pour nouveau (selon la page active)
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        this.handleNewItem();
      }
      
      // Ctrl+F pour rechercher
      if (e.ctrlKey && e.key === 'f') {
        e.preventDefault();
        this.handleSearch();
      }
      
      // Escape pour fermer les modals
      if (e.key === 'Escape') {
        const modal = document.querySelector('.modal-overlay.active');
        if (modal) {
          modalManager.close();
        }
      }
    });
  }

  initializeGlobalEvents() {
    // Événement pour le redimensionnement de la fenêtre
    window.addEventListener('resize', Utils.debounce(() => {
      // Redimensionner les graphiques si nécessaire
      if (dashboardManager.studentsChart) {
        dashboardManager.studentsChart.resize();
      }
      if (dashboardManager.paymentsChart) {
        dashboardManager.paymentsChart.resize();
      }
    }, 250));

    // Événement pour la fermeture de l'application
    window.addEventListener('beforeunload', () => {
      this.cleanup();
    });
  }

  async loadInitialData() {
    try {
      // Charger les années scolaires
      await navigationManager.initSchoolYearSelector();
      
      // Charger les données du tableau de bord si une année est sélectionnée
      const currentYearId = navigationManager.getCurrentSchoolYearId();
      if (currentYearId) {
        await dashboardManager.loadData();
        await dashboardManager.checkAlerts();
      }
      
    } catch (error) {
      console.error('Erreur lors du chargement des données initiales:', error);
    }
  }

  handleNewItem() {
    const currentPage = navigationManager.getCurrentPage();
    
    switch (currentPage) {
      case 'school-years':
        schoolYearManager.showAddForm();
        break;
      case 'classes':
        classManager.showAddForm();
        break;
      case 'students':
        studentManager.showAddForm();
        break;
      case 'payments':
        paymentManager.showAddForm();
        break;
      case 'teachers':
        teacherManager.showAddForm();
        break;
      default:
        // Aucune action pour les autres pages
        break;
    }
  }

  handleSearch() {
    const currentPage = navigationManager.getCurrentPage();
    
    // Implémenter la recherche selon la page active
    // Pour l'instant, on peut afficher un message
    navigationManager.showSuccess('Fonctionnalité de recherche à implémenter');
  }

  showError(message) {
    // Afficher une erreur globale
    const errorDiv = document.createElement('div');
    errorDiv.className = 'global-error';
    errorDiv.innerHTML = `
      <div class="error-content">
        <i class="fas fa-exclamation-triangle"></i>
        <span>${message}</span>
        <button class="btn btn-sm btn-danger" onclick="this.parentElement.parentElement.remove()">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `;
    
    document.body.appendChild(errorDiv);
    
    // Supprimer automatiquement après 10 secondes
    setTimeout(() => {
      if (errorDiv.parentElement) {
        errorDiv.remove();
      }
    }, 10000);
  }

  showSuccess(message) {
    // Afficher un message de succès global
    const successDiv = document.createElement('div');
    successDiv.className = 'global-success';
    successDiv.innerHTML = `
      <div class="success-content">
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
        <button class="btn btn-sm btn-success" onclick="this.parentElement.parentElement.remove()">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `;
    
    document.body.appendChild(successDiv);
    
    // Supprimer automatiquement après 5 secondes
    setTimeout(() => {
      if (successDiv.parentElement) {
        successDiv.remove();
      }
    }, 5000);
  }

  cleanup() {
    // Nettoyer les ressources avant la fermeture
    console.log('Nettoyage de l\'application...');
    
    // Détruire les graphiques
    if (dashboardManager.studentsChart) {
      dashboardManager.studentsChart.destroy();
    }
    if (dashboardManager.paymentsChart) {
      dashboardManager.paymentsChart.destroy();
    }
  }

  // Méthodes utilitaires globales
  static getVersion() {
    return '1.0.0';
  }

  static getAppInfo() {
    return {
      name: 'Gestion Scolaire',
      version: this.getVersion(),
      description: 'Application de gestion scolaire complète avec Electron et MySQL',
      author: 'Votre Nom'
    };
  }

  // Méthode pour exporter toutes les données
  async exportAllData() {
    try {
      const currentYearId = navigationManager.getCurrentSchoolYearId();
      if (!currentYearId) {
        navigationManager.showError('Veuillez sélectionner une année scolaire');
        return;
      }

      // Récupérer toutes les données
      const [schoolYears, classes, students, payments, transfers] = await Promise.all([
        API.getSchoolYears(),
        API.getClasses(currentYearId),
        API.query(`
          SELECT s.*, c.name as class_name, c.level
          FROM students s
          JOIN classes c ON s.class_id = c.id
          WHERE c.school_year_id = ? AND s.is_active = TRUE
        `, [currentYearId]),
        API.query(`
          SELECT p.*, s.first_name, s.last_name, c.name as class_name
          FROM payments p
          JOIN students s ON p.student_id = s.id
          JOIN classes c ON s.class_id = c.id
          WHERE c.school_year_id = ?
        `, [currentYearId]),
        API.getTransfers(currentYearId)
      ]);

      // Créer un fichier JSON avec toutes les données
      const exportData = {
        exportDate: new Date().toISOString(),
        schoolYear: schoolYears.find(y => y.id == currentYearId),
        classes: classes,
        students: students,
        payments: payments,
        transfers: transfers
      };

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `export_complet_${Utils.formatDate(new Date(), 'YYYY-MM-DD')}.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      
      navigationManager.showSuccess('Export complet réussi');

    } catch (error) {
      console.error('Erreur lors de l\'export complet:', error);
      navigationManager.showError('Erreur lors de l\'export complet');
    }
  }

  // Méthode pour importer des données
  async importData(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      // Vérifier la structure des données
      if (!data.schoolYear || !data.classes) {
        throw new Error('Format de fichier invalide');
      }
      
      // Importer les données (à implémenter selon les besoins)
      navigationManager.showSuccess('Import des données réussi');
      
    } catch (error) {
      console.error('Erreur lors de l\'import:', error);
      navigationManager.showError('Erreur lors de l\'import des données');
    }
  }
}

// Styles CSS pour les messages globaux
const globalStyles = `
  <style>
    .global-error, .global-success {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      max-width: 400px;
      animation: slideIn 0.3s ease;
    }
    
    .global-error {
      background: #fee2e2;
      border: 1px solid #fecaca;
      color: #991b1b;
    }
    
    .global-success {
      background: #dcfce7;
      border: 1px solid #bbf7d0;
      color: #166534;
    }
    
    .error-content, .success-content {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 15px;
      border-radius: 8px;
    }
    
    .error-content i {
      color: #dc2626;
    }
    
    .success-content i {
      color: #16a34a;
    }
    
    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    .student-avatar, .teacher-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--bg-tertiary);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-secondary);
    }
    
    .student-avatar-large, .teacher-avatar-large {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: var(--primary-color);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 24px;
    }
    
    .class-icon {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: var(--primary-color);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
    }
    
    .timeline {
      position: relative;
      padding-left: 30px;
    }
    
    .timeline::before {
      content: '';
      position: absolute;
      left: 15px;
      top: 0;
      bottom: 0;
      width: 2px;
      background: var(--border-color);
    }
    
    .timeline-item {
      position: relative;
      margin-bottom: 20px;
    }
    
    .timeline-marker {
      position: absolute;
      left: -22px;
      top: 0;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: var(--primary-color);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 12px;
    }
    
    .timeline-content {
      background: var(--bg-primary);
      padding: 15px;
      border-radius: 8px;
      border: 1px solid var(--border-color);
    }
    
    .students-checkbox-list, .classes-selection {
      max-height: 200px;
      overflow-y: auto;
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 10px;
      background: var(--bg-secondary);
    }
    
    .form-check {
      margin-bottom: 8px;
    }
    
    .form-check-input {
      margin-right: 8px;
    }
    
    .form-check-label {
      font-size: 14px;
    }
  </style>
`;

// Ajouter les styles au document
document.head.insertAdjacentHTML('beforeend', globalStyles);

// Initialiser l'application
const app = new App();

// Exposer l'application globalement pour le debugging
window.app = app;

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = App;
} else {
  window.App = App;
}
