// Gestionnaire de navigation
class NavigationManager {
  constructor() {
    this.currentPage = 'dashboard';
    this.navItems = document.querySelectorAll('.nav-item');
    this.pages = document.querySelectorAll('.page');
    this.pageTitle = document.querySelector('.page-title');
    this.breadcrumb = document.querySelector('.breadcrumb');
    
    this.init();
  }

  init() {
    // Événements de navigation
    this.navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const page = item.dataset.page;
        this.navigateTo(page);
      });
    });

    // Gestion du sélecteur d'année scolaire
    this.initSchoolYearSelector();
    
    // Gestionnaire de changement d'année scolaire
    this.setupSchoolYearChangeListener();
  }

  setupSchoolYearChangeListener() {
    // Écouter les changements d'année scolaire
    document.addEventListener('schoolYearChanged', async (event) => {
      const { schoolYearId } = event.detail;
      
      // Mettre à jour les données de chaque module selon la page active
      const activePage = document.querySelector('.page.active');
      if (!activePage) return;
      
      const pageId = activePage.id.replace('-page', '');
      
      switch (pageId) {
        case 'dashboard':
          if (window.dashboardManager) {
            await dashboardManager.loadData(schoolYearId);
          }
          break;
        case 'classes':
          if (window.classesManager) {
            await classesManager.loadData(schoolYearId);
          }
          break;
        case 'students':
          if (window.studentsManager) {
            await studentsManager.loadData(schoolYearId);
          }
          break;
        case 'payments':
          if (window.paymentsManager) {
            await paymentsManager.loadData(schoolYearId);
          }
          break;
        case 'transfers':
          if (window.transfersManager) {
            await transfersManager.loadData(schoolYearId);
          }
          break;
        case 'teachers':
          if (window.teachersManager) {
            await teachersManager.loadData(schoolYearId);
          }
          break;
        case 'schedules':
          if (window.scheduleManager) {
            await scheduleManager.loadData(schoolYearId);
          }
          break;
        case 'report-cards':
          if (window.reportCardManager) {
            await reportCardManager.loadData(schoolYearId);
          }
          break;
        case 'settings':
          if (window.settingsManager) {
            await settingsManager.loadData();
          }
          break;
      }
    });
  }

  navigateTo(page) {
    // Mettre à jour la navigation
    this.navItems.forEach(item => {
      item.classList.remove('active');
      if (item.dataset.page === page) {
        item.classList.add('active');
      }
    });

    // Masquer toutes les pages
    this.pages.forEach(p => p.classList.remove('active'));
    
    // Afficher la page demandée
    const targetPage = document.getElementById(`${page}-page`);
    if (targetPage) {
      targetPage.classList.add('active');
      this.currentPage = page;
      
      // Mettre à jour le titre et le breadcrumb
      this.updatePageHeader(page);
      
      // Déclencher les événements de navigation
      this.triggerPageEvent(page);
    }
  }

  updatePageHeader(page) {
    const pageConfig = {
      dashboard: {
        title: 'Tableau de bord',
        breadcrumb: ['Accueil']
      },
      'school-years': {
        title: 'Années scolaires',
        breadcrumb: ['Accueil', 'Années scolaires']
      },
      classes: {
        title: 'Classes',
        breadcrumb: ['Accueil', 'Classes']
      },
      students: {
        title: 'Élèves',
        breadcrumb: ['Accueil', 'Élèves']
      },
      payments: {
        title: 'Paiements',
        breadcrumb: ['Accueil', 'Paiements']
      },
      transfers: {
        title: 'Transferts',
        breadcrumb: ['Accueil', 'Transferts']
      },
      teachers: {
        title: 'Enseignants',
        breadcrumb: ['Accueil', 'Enseignants']
      }
    };

    const config = pageConfig[page];
    if (config) {
      this.pageTitle.textContent = config.title;
      this.updateBreadcrumb(config.breadcrumb);
    }
  }

  updateBreadcrumb(items) {
    this.breadcrumb.innerHTML = items.map((item, index) => {
      const isLast = index === items.length - 1;
      const className = isLast ? 'breadcrumb-item active' : 'breadcrumb-item';
      return `<span class="${className}">${item}</span>`;
    }).join(' > ');
  }

  triggerPageEvent(page) {
    // Déclencher un événement personnalisé pour que les modules puissent réagir
    const event = new CustomEvent('pageChanged', {
      detail: { page: page }
    });
    document.dispatchEvent(event);
  }

  async initSchoolYearSelector() {
    const selector = document.getElementById('current-school-year');
    
    try {
      const schoolYears = await API.getSchoolYears();
      
      // Vider le sélecteur
      selector.innerHTML = '<option value="">Sélectionner une année</option>';
      
      // Ajouter les années scolaires
      schoolYears.forEach(year => {
        const option = document.createElement('option');
        option.value = year.id;
        option.textContent = year.name;
        if (year.is_active) {
          option.selected = true;
          // Déclencher le changement pour charger les données
          this.onSchoolYearChange(year.id);
        }
        selector.appendChild(option);
      });
      
      // Événement de changement
      selector.addEventListener('change', (e) => {
        this.onSchoolYearChange(e.target.value);
      });
      
    } catch (error) {
      console.error('Erreur lors du chargement des années scolaires:', error);
      this.showError('Impossible de charger les années scolaires');
    }
  }

  async onSchoolYearChange(schoolYearId) {
    if (!schoolYearId) {
      // Réinitialiser les données
      this.clearAllData();
      return;
    }

    // Déclencher un événement pour que les modules mettent à jour leurs données
    const event = new CustomEvent('schoolYearChanged', {
      detail: { schoolYearId: schoolYearId }
    });
    document.dispatchEvent(event);

    // Mettre à jour les filtres de classes
    await this.updateClassFilters(schoolYearId);
  }

  async updateClassFilters(schoolYearId) {
    try {
      const classes = await API.getClasses(schoolYearId);
      
      // Mettre à jour tous les sélecteurs de classes
      const classSelectors = document.querySelectorAll('#class-filter, #payment-class-filter');
      
      classSelectors.forEach(selector => {
        // Sauvegarder la valeur actuelle
        const currentValue = selector.value;
        
        // Vider le sélecteur
        selector.innerHTML = '<option value="">Toutes les classes</option>';
        
        // Ajouter les classes
        classes.forEach(cls => {
          const option = document.createElement('option');
          option.value = cls.id;
          option.textContent = `${cls.level} - ${cls.name}`;
          selector.appendChild(option);
        });
        
        // Restaurer la valeur si elle existe encore
        if (currentValue && classes.find(c => c.id == currentValue)) {
          selector.value = currentValue;
        }
      });
      
    } catch (error) {
      console.error('Erreur lors du chargement des classes:', error);
    }
  }

  clearAllData() {
    // Nettoyer les tableaux
    const tables = document.querySelectorAll('.data-table tbody');
    tables.forEach(tbody => {
      tbody.innerHTML = '<tr><td colspan="100%" class="text-center text-muted">Aucune donnée disponible</td></tr>';
    });

    // Nettoyer les statistiques
    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach(stat => {
      stat.textContent = '0';
    });

    // Nettoyer les graphiques
    const charts = document.querySelectorAll('canvas');
    charts.forEach(canvas => {
      const chart = Chart.getChart(canvas);
      if (chart) {
        chart.destroy();
      }
    });
  }

  showError(message) {
    // Créer une alerte d'erreur
    const alert = document.createElement('div');
    alert.className = 'alert alert-danger';
    alert.innerHTML = `
      <i class="fas fa-exclamation-triangle"></i>
      <span>${message}</span>
    `;
    
    // Insérer en haut de la zone de contenu
    const contentArea = document.querySelector('.content-area');
    contentArea.insertBefore(alert, contentArea.firstChild);
    
    // Supprimer après 5 secondes
    setTimeout(() => {
      alert.remove();
    }, 5000);
  }

  showSuccess(message) {
    // Créer une alerte de succès
    const alert = document.createElement('div');
    alert.className = 'alert alert-success';
    alert.innerHTML = `
      <i class="fas fa-check-circle"></i>
      <span>${message}</span>
    `;
    
    // Insérer en haut de la zone de contenu
    const contentArea = document.querySelector('.content-area');
    contentArea.insertBefore(alert, contentArea.firstChild);
    
    // Supprimer après 3 secondes
    setTimeout(() => {
      alert.remove();
    }, 3000);
  }

  // Méthode pour obtenir l'année scolaire actuelle
  getCurrentSchoolYearId() {
    const selector = document.getElementById('current-school-year');
    return selector ? selector.value : null;
  }

  // Méthode pour obtenir la page actuelle
  getCurrentPage() {
    return this.currentPage;
  }

  // Méthode pour revenir à la page précédente (si nécessaire)
  goBack() {
    // Implémentation simple - pourrait être améliorée avec un historique
    if (this.currentPage !== 'dashboard') {
      this.navigateTo('dashboard');
    }
  }
}

// Instance globale
const navigationManager = new NavigationManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = NavigationManager;
} else {
  window.NavigationManager = NavigationManager;
  window.navigationManager = navigationManager;
}
