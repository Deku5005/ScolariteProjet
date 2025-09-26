// Gestionnaire des paramètres
class SettingsManager {
  constructor() {
    this.currentUser = null;
    this.settings = {
      theme: 'light',
      language: 'fr',
      notifications: true
    };
  }

  init() {
    this.loadSettings();
    this.setupEventListeners();
  }

  loadSettings() {
    // Charger les paramètres depuis le localStorage
    const savedSettings = localStorage.getItem('app_settings');
    if (savedSettings) {
      this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
    }

    // Appliquer les paramètres
    this.applyTheme(this.settings.theme);
    this.applyLanguage(this.settings.language);
  }

  setupEventListeners() {
    document.addEventListener('click', (e) => {
      if (e.target.matches('[data-action="toggle-theme"]')) {
        this.toggleTheme();
      } else if (e.target.matches('[data-action="change-language"]')) {
        const language = e.target.dataset.language;
        this.changeLanguage(language);
      } else if (e.target.matches('[data-action="change-password"]')) {
        this.showChangePasswordModal();
      } else if (e.target.matches('[data-action="manage-users"]')) {
        this.showUsersManagement();
      } else if (e.target.matches('[data-action="save-settings"]')) {
        this.saveSettings();
      }
    });
  }

  async loadData() {
    try {
      // Récupérer les informations de l'utilisateur actuel
      const token = localStorage.getItem('auth_token');
      if (token) {
        this.currentUser = await API.verifyToken(token);
      }

      this.renderSettings();
    } catch (error) {
      console.error('Erreur lors du chargement des paramètres:', error);
      navigationManager.showError('Impossible de charger les paramètres');
    }
  }

  renderSettings() {
    const container = document.getElementById('settings-content');
    if (!container) return;

    let html = `
      <div class="settings-container">
        <div class="settings-section">
          <h3>Paramètres généraux</h3>
          
          <div class="setting-item">
            <div class="setting-info">
              <h4>Thème</h4>
              <p>Choisissez entre le mode clair et sombre</p>
            </div>
            <div class="setting-control">
              <button class="btn ${this.settings.theme === 'light' ? 'btn-primary' : 'btn-outline-primary'}" 
                      data-action="toggle-theme" data-theme="light">
                <i class="fas fa-sun"></i> Clair
              </button>
              <button class="btn ${this.settings.theme === 'dark' ? 'btn-primary' : 'btn-outline-primary'}" 
                      data-action="toggle-theme" data-theme="dark">
                <i class="fas fa-moon"></i> Sombre
              </button>
            </div>
          </div>
          
          <div class="setting-item">
            <div class="setting-info">
              <h4>Langue</h4>
              <p>Sélectionnez votre langue préférée</p>
            </div>
            <div class="setting-control">
              <button class="btn ${this.settings.language === 'fr' ? 'btn-primary' : 'btn-outline-primary'}" 
                      data-action="change-language" data-language="fr">
                <i class="fas fa-flag"></i> Français
              </button>
              <button class="btn ${this.settings.language === 'en' ? 'btn-primary' : 'btn-outline-primary'}" 
                      data-action="change-language" data-language="en">
                <i class="fas fa-flag"></i> English
              </button>
            </div>
          </div>
        </div>
        
        <div class="settings-section">
          <h3>Compte utilisateur</h3>
          
          ${this.currentUser ? `
            <div class="user-info">
              <div class="user-avatar">
                <i class="fas fa-user"></i>
              </div>
              <div class="user-details">
                <h4>${this.currentUser.first_name} ${this.currentUser.last_name}</h4>
                <p>${this.currentUser.email}</p>
                <span class="role-badge ${this.currentUser.role}">${this.getRoleLabel(this.currentUser.role)}</span>
              </div>
            </div>
            
            <div class="setting-item">
              <div class="setting-info">
                <h4>Mot de passe</h4>
                <p>Modifiez votre mot de passe</p>
              </div>
              <div class="setting-control">
                <button class="btn btn-outline-primary" data-action="change-password">
                  <i class="fas fa-key"></i> Changer le mot de passe
                </button>
              </div>
            </div>
          ` : ''}
        </div>
        
        ${this.currentUser?.role === 'admin' ? `
          <div class="settings-section">
            <h3>Administration</h3>
            
            <div class="setting-item">
              <div class="setting-info">
                <h4>Gestion des utilisateurs</h4>
                <p>Créer et gérer les comptes utilisateurs</p>
              </div>
              <div class="setting-control">
                <button class="btn btn-outline-primary" data-action="manage-users">
                  <i class="fas fa-users"></i> Gérer les utilisateurs
                </button>
              </div>
            </div>
          </div>
        ` : ''}
        
        <div class="settings-actions">
          <button class="btn btn-primary" data-action="save-settings">
            <i class="fas fa-save"></i> Sauvegarder les paramètres
          </button>
        </div>
      </div>
    `;

    container.innerHTML = html;
  }

  toggleTheme() {
    this.settings.theme = this.settings.theme === 'light' ? 'dark' : 'light';
    this.applyTheme(this.settings.theme);
    this.renderSettings();
  }

  applyTheme(theme) {
    document.body.className = theme === 'dark' ? 'dark-theme' : 'light-theme';
  }

  changeLanguage(language) {
    this.settings.language = language;
    this.applyLanguage(language);
    this.renderSettings();
  }

  applyLanguage(language) {
    // Ici vous pouvez implémenter la logique de changement de langue
    document.documentElement.lang = language;
    // Vous pouvez charger des fichiers de traduction selon la langue
  }

  async showChangePasswordModal() {
    const modal = new Modal('Changer le mot de passe', `
      <form id="change-password-form">
        <div class="form-group">
          <label class="form-label" for="current-password">Mot de passe actuel</label>
          <input type="password" id="current-password" class="form-input" required>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="new-password">Nouveau mot de passe</label>
          <input type="password" id="new-password" class="form-input" required minlength="6">
        </div>
        
        <div class="form-group">
          <label class="form-label" for="confirm-password">Confirmer le nouveau mot de passe</label>
          <input type="password" id="confirm-password" class="form-input" required minlength="6">
        </div>
      </form>
    `, [
      { text: 'Annuler', class: 'btn-secondary', action: 'close' },
      { text: 'Changer', class: 'btn-primary', action: 'save' }
    ]);

    modal.show();

    modal.onAction('save', () => {
      this.handlePasswordChange();
    });
  }

  async handlePasswordChange() {
    try {
      const currentPassword = document.getElementById('current-password').value;
      const newPassword = document.getElementById('new-password').value;
      const confirmPassword = document.getElementById('confirm-password').value;

      if (newPassword !== confirmPassword) {
        navigationManager.showError('Les mots de passe ne correspondent pas');
        return;
      }

      if (newPassword.length < 6) {
        navigationManager.showError('Le mot de passe doit contenir au moins 6 caractères');
        return;
      }

      await API.changePassword(currentPassword, newPassword);
      modal.close();
      navigationManager.showSuccess('Mot de passe changé avec succès');
    } catch (error) {
      console.error('Erreur lors du changement de mot de passe:', error);
      navigationManager.showError('Erreur lors du changement de mot de passe');
    }
  }

  async showUsersManagement() {
    try {
      const users = await API.getUsers();

      const modal = new Modal('Gestion des utilisateurs', `
        <div class="users-management">
          <div class="users-header">
            <h4>Utilisateurs</h4>
            <button class="btn btn-primary" data-action="add-user">
              <i class="fas fa-plus"></i> Ajouter un utilisateur
            </button>
          </div>
          
          <div class="users-list">
            ${users.map(user => `
              <div class="user-item ${user.is_active ? 'active' : 'inactive'}">
                <div class="user-info">
                  <div class="user-avatar">
                    <i class="fas fa-user"></i>
                  </div>
                  <div class="user-details">
                    <h5>${user.first_name} ${user.last_name}</h5>
                    <p>${user.email}</p>
                    <span class="role-badge ${user.role}">${this.getRoleLabel(user.role)}</span>
                  </div>
                </div>
                <div class="user-actions">
                  <button class="btn btn-sm btn-outline-primary" data-action="edit-user" data-user-id="${user.id}">
                    <i class="fas fa-edit"></i>
                  </button>
                  <button class="btn btn-sm btn-outline-danger" data-action="delete-user" data-user-id="${user.id}">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `, [
        { text: 'Fermer', class: 'btn-secondary', action: 'close' }
      ]);

      modal.show();

      // Gérer les actions sur les utilisateurs
      modal.element.addEventListener('click', (e) => {
        if (e.target.matches('[data-action="add-user"]')) {
          this.showAddUserModal();
        } else if (e.target.matches('[data-action="edit-user"]')) {
          const userId = e.target.dataset.userId;
          this.showEditUserModal(userId);
        } else if (e.target.matches('[data-action="delete-user"]')) {
          const userId = e.target.dataset.userId;
          this.deleteUser(userId);
        }
      });
    } catch (error) {
      console.error('Erreur lors du chargement des utilisateurs:', error);
      navigationManager.showError('Impossible de charger les utilisateurs');
    }
  }

  async showAddUserModal() {
    const modal = new Modal('Ajouter un utilisateur', `
      <form id="add-user-form">
        <div class="form-group">
          <label class="form-label" for="user-first-name">Prénom</label>
          <input type="text" id="user-first-name" class="form-input" required>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="user-last-name">Nom</label>
          <input type="text" id="user-last-name" class="form-input" required>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="user-email">Email</label>
          <input type="email" id="user-email" class="form-input" required>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="user-password">Mot de passe</label>
          <input type="password" id="user-password" class="form-input" required minlength="6">
        </div>
        
        <div class="form-group">
          <label class="form-label" for="user-role">Rôle</label>
          <select id="user-role" class="form-select" required>
            <option value="teacher">Enseignant</option>
            <option value="secretary">Secrétaire</option>
            <option value="admin">Administrateur</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="user-permissions">Permissions</label>
          <select id="user-permissions" class="form-select" required>
            <option value="read">Lecture seule</option>
            <option value="write">Lecture et écriture</option>
            <option value="all">Toutes permissions</option>
          </select>
        </div>
      </form>
    `, [
      { text: 'Annuler', class: 'btn-secondary', action: 'close' },
      { text: 'Créer', class: 'btn-primary', action: 'save' }
    ]);

    modal.show();

    modal.onAction('save', () => {
      this.handleAddUser();
    });
  }

  async handleAddUser() {
    try {
      const userData = {
        first_name: document.getElementById('user-first-name').value,
        last_name: document.getElementById('user-last-name').value,
        email: document.getElementById('user-email').value,
        password: document.getElementById('user-password').value,
        role: document.getElementById('user-role').value,
        permissions: document.getElementById('user-permissions').value
      };

      await API.createUser(userData);
      modal.close();
      navigationManager.showSuccess('Utilisateur créé avec succès');
      this.showUsersManagement(); // Rafraîchir la liste
    } catch (error) {
      console.error('Erreur lors de la création de l\'utilisateur:', error);
      navigationManager.showError('Erreur lors de la création de l\'utilisateur');
    }
  }

  async deleteUser(userId) {
    try {
      const confirmed = await navigationManager.confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?');
      if (!confirmed) return;

      await API.deleteUser(userId);
      navigationManager.showSuccess('Utilisateur supprimé avec succès');
      this.showUsersManagement(); // Rafraîchir la liste
    } catch (error) {
      console.error('Erreur lors de la suppression de l\'utilisateur:', error);
      navigationManager.showError('Erreur lors de la suppression de l\'utilisateur');
    }
  }

  getRoleLabel(role) {
    const labels = {
      admin: 'Administrateur',
      teacher: 'Enseignant',
      secretary: 'Secrétaire'
    };
    return labels[role] || role;
  }

  saveSettings() {
    localStorage.setItem('app_settings', JSON.stringify(this.settings));
    navigationManager.showSuccess('Paramètres sauvegardés');
  }
}

// Instance globale
const settingsManager = new SettingsManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SettingsManager;
} else {
  window.SettingsManager = SettingsManager;
  window.settingsManager = settingsManager;
}
