// Gestionnaire du tableau de bord
class DashboardManager {
  constructor() {
    this.currentSchoolYearId = null;
    this.studentsChart = null;
    this.paymentsChart = null;
    this.init();
  }

  init() {
    // Écouter les changements de page
    document.addEventListener('pageChanged', (e) => {
      if (e.detail.page === 'dashboard') {
        this.loadData();
      }
    });

    // Écouter les changements d'année scolaire
    document.addEventListener('schoolYearChanged', (e) => {
      this.currentSchoolYearId = e.detail.schoolYearId;
      this.loadData();
    });

    // Événement pour le bouton de rafraîchissement
    const refreshBtn = document.getElementById('refresh-stats');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        this.loadData();
      });
    }
  }

  async loadData() {
    if (!this.currentSchoolYearId) {
      this.renderEmptyDashboard();
      return;
    }

    try {
      // Charger les statistiques
      const stats = await API.getDashboardStats(this.currentSchoolYearId);
      this.updateStatistics(stats);
      
      // Charger les graphiques
      await this.loadCharts(stats);
      
    } catch (error) {
      console.error('Erreur lors du chargement des données du tableau de bord:', error);
      navigationManager.showError('Impossible de charger les données du tableau de bord');
    }
  }

  updateStatistics(stats) {
    // Mettre à jour les cartes de statistiques
    const totalStudents = stats.studentsByClass.reduce((sum, cls) => sum + cls.student_count, 0);
    const totalClasses = stats.studentsByClass.length;
    
    const paymentStats = stats.paymentStats[0] || {};
    const totalPayments = paymentStats.total_paid_amount || 0;
    const overduePayments = paymentStats.overdue_count || 0;

    // Mettre à jour les éléments DOM
    document.getElementById('total-students').textContent = totalStudents;
    document.getElementById('total-classes').textContent = totalClasses;
    document.getElementById('total-payments').textContent = Utils.formatCurrency(totalPayments);
    document.getElementById('overdue-payments').textContent = overduePayments;
  }

  async loadCharts(stats) {
    // Détruire les graphiques existants
    if (this.studentsChart) {
      this.studentsChart.destroy();
    }
    if (this.paymentsChart) {
      this.paymentsChart.destroy();
    }

    // Créer le graphique des élèves par classe
    await this.createStudentsChart(stats.studentsByClass);
    
    // Créer le graphique des paiements
    await this.createPaymentsChart(stats.paymentStats[0]);
  }

  async createStudentsChart(studentsByClass) {
    const ctx = document.getElementById('students-chart');
    if (!ctx) return;

    const labels = studentsByClass.map(cls => `${cls.level} ${cls.name}`);
    const data = studentsByClass.map(cls => cls.student_count);
    const colors = this.generateColors(studentsByClass.length);

    this.studentsChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 20,
              usePointStyle: true
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const label = context.label || '';
                const value = context.parsed;
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = ((value / total) * 100).toFixed(1);
                return `${label}: ${value} élèves (${percentage}%)`;
              }
            }
          }
        }
      }
    });
  }

  async createPaymentsChart(paymentStats) {
    const ctx = document.getElementById('payments-chart');
    if (!ctx) return;

    const totalAmount = paymentStats.total_amount || 0;
    const paidAmount = paymentStats.paid_amount || 0;
    const pendingAmount = paymentStats.pending_amount || 0;
    const overdueAmount = paymentStats.overdue_amount || 0;

    this.paymentsChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Montant total', 'Montant perçu', 'En attente', 'En retard'],
        datasets: [{
          label: 'Montants (€)',
          data: [totalAmount, paidAmount, pendingAmount, overdueAmount],
          backgroundColor: [
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(239, 68, 68, 0.8)'
          ],
          borderColor: [
            'rgba(59, 130, 246, 1)',
            'rgba(16, 185, 129, 1)',
            'rgba(245, 158, 11, 1)',
            'rgba(239, 68, 68, 1)'
          ],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const value = context.parsed.y;
                return Utils.formatCurrency(value);
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                return Utils.formatCurrency(value);
              }
            }
          }
        }
      }
    });
  }

  generateColors(count) {
    const colors = [
      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6366F1'
    ];
    
    const result = [];
    for (let i = 0; i < count; i++) {
      result.push(colors[i % colors.length]);
    }
    return result;
  }

  renderEmptyDashboard() {
    // Réinitialiser les statistiques
    document.getElementById('total-students').textContent = '0';
    document.getElementById('total-classes').textContent = '0';
    document.getElementById('total-payments').textContent = '0,00 €';
    document.getElementById('overdue-payments').textContent = '0';

    // Détruire les graphiques
    if (this.studentsChart) {
      this.studentsChart.destroy();
      this.studentsChart = null;
    }
    if (this.paymentsChart) {
      this.paymentsChart.destroy();
      this.paymentsChart = null;
    }

    // Afficher un message dans les graphiques
    const studentsCtx = document.getElementById('students-chart');
    const paymentsCtx = document.getElementById('payments-chart');
    
    if (studentsCtx) {
      const ctx = studentsCtx.getContext('2d');
      ctx.clearRect(0, 0, studentsCtx.width, studentsCtx.height);
      ctx.fillStyle = '#64748b';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Sélectionnez une année scolaire', studentsCtx.width / 2, studentsCtx.height / 2);
    }
    
    if (paymentsCtx) {
      const ctx = paymentsCtx.getContext('2d');
      ctx.clearRect(0, 0, paymentsCtx.width, paymentsCtx.height);
      ctx.fillStyle = '#64748b';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Sélectionnez une année scolaire', paymentsCtx.width / 2, paymentsCtx.height / 2);
    }
  }

  // Méthode pour exporter les statistiques
  async exportStatistics() {
    if (!this.currentSchoolYearId) {
      navigationManager.showError('Veuillez sélectionner une année scolaire');
      return;
    }

    try {
      const stats = await API.getDashboardStats(this.currentSchoolYearId);
      
      // Préparer les données pour l'export
      const exportData = [
        {
          'Type': 'Statistiques générales',
          'Élèves inscrits': stats.studentsByClass.reduce((sum, cls) => sum + cls.student_count, 0),
          'Classes actives': stats.studentsByClass.length,
          'Paiements reçus': Utils.formatCurrency(stats.paymentStats[0]?.paid_amount || 0),
          'Paiements en retard': stats.paymentStats[0]?.overdue_count || 0
        }
      ];

      // Ajouter les données par classe
      stats.studentsByClass.forEach(cls => {
        exportData.push({
          'Type': 'Classe',
          'Élèves inscrits': cls.student_count,
          'Classes actives': cls.name,
          'Paiements reçus': '-',
          'Paiements en retard': '-'
        });
      });

      const filename = `statistiques_${Utils.formatDate(new Date(), 'YYYY-MM-DD')}.csv`;
      Utils.exportToCSV(exportData, filename);
      
      navigationManager.showSuccess('Export des statistiques réussi');

    } catch (error) {
      console.error('Erreur lors de l\'export:', error);
      navigationManager.showError('Erreur lors de l\'export des statistiques');
    }
  }

  // Méthode pour obtenir un résumé rapide
  async getQuickSummary() {
    if (!this.currentSchoolYearId) {
      return {
        students: 0,
        classes: 0,
        payments: 0,
        overdue: 0
      };
    }

    try {
      const stats = await API.getDashboardStats(this.currentSchoolYearId);
      return {
        students: stats.studentsByClass.reduce((sum, cls) => sum + cls.student_count, 0),
        classes: stats.studentsByClass.length,
        payments: stats.paymentStats[0]?.paid_amount || 0,
        overdue: stats.paymentStats[0]?.overdue_count || 0
      };
    } catch (error) {
      console.error('Erreur lors du chargement du résumé:', error);
      return {
        students: 0,
        classes: 0,
        payments: 0,
        overdue: 0
      };
    }
  }

  // Méthode pour afficher les alertes importantes
  async checkAlerts() {
    if (!this.currentSchoolYearId) return;

    try {
      const stats = await API.getDashboardStats(this.currentSchoolYearId);
      const alerts = [];

      // Vérifier les paiements en retard
      const overdueCount = stats.paymentStats[0]?.overdue_count || 0;
      if (overdueCount > 0) {
        alerts.push({
          type: 'warning',
          message: `${overdueCount} paiement(s) en retard nécessitent votre attention`,
          action: () => {
            navigationManager.navigateTo('payments');
            document.getElementById('payment-status-filter').value = 'overdue';
            document.getElementById('payment-status-filter').dispatchEvent(new Event('change'));
          }
        });
      }

      // Vérifier les classes vides
      const emptyClasses = stats.studentsByClass.filter(cls => cls.student_count === 0);
      if (emptyClasses.length > 0) {
        alerts.push({
          type: 'info',
          message: `${emptyClasses.length} classe(s) sans élèves`,
          action: () => {
            navigationManager.navigateTo('classes');
          }
        });
      }

      // Afficher les alertes
      this.displayAlerts(alerts);

    } catch (error) {
      console.error('Erreur lors de la vérification des alertes:', error);
    }
  }

  displayAlerts(alerts) {
    const alertsContainer = document.querySelector('.dashboard-alerts');
    if (!alertsContainer) return;

    alertsContainer.innerHTML = alerts.map(alert => `
      <div class="alert alert-${alert.type} alert-dismissible">
        <i class="fas fa-${alert.type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
        <span>${alert.message}</span>
        <button class="btn btn-sm btn-${alert.type} ms-2" onclick="(${alert.action.toString()})()">
          Voir
        </button>
      </div>
    `).join('');
  }
}

// Instance globale
const dashboardManager = new DashboardManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DashboardManager;
} else {
  window.DashboardManager = DashboardManager;
  window.dashboardManager = dashboardManager;
}
