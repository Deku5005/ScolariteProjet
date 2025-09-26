// Gestionnaire d'authentification
class AuthManager {
  constructor() {
    this.currentUser = null;
    this.isAuthenticated = false;
    this.init();
  }

  init() {
    // Vérifier si l'utilisateur est déjà connecté
    this.checkAuthStatus();
  }

  async checkAuthStatus() {
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        // Vérifier la validité du token
        const user = await API.verifyToken(token);
        if (user) {
          this.currentUser = user;
          this.isAuthenticated = true;
          this.showMainApp();
          return;
        }
      }
      this.showLoginForm();
    } catch (error) {
      console.error('Erreur lors de la vérification de l\'authentification:', error);
      this.showLoginForm();
    }
  }

  showLoginForm() {
    // Masquer l'application principale
    document.querySelector('.app-container').style.display = 'none';
    
    // Créer et afficher le formulaire de connexion
    const loginHTML = `
      <div class="login-container">
        <div class="login-card">
          <div class="login-header">
            <div class="logo">
              <i class="fas fa-graduation-cap"></i>
              <span>Gestion Scolaire</span>
            </div>
            <h2>Connexion</h2>
          </div>
          
          <form id="login-form" class="login-form">
            <div class="form-group">
              <label class="form-label" for="email">Email</label>
              <input type="email" id="email" class="form-input" required placeholder="admin@ecole.fr">
            </div>
            
            <div class="form-group">
              <label class="form-label" for="password">Mot de passe</label>
              <input type="password" id="password" class="form-input" required placeholder="admin123">
            </div>
            
            <button type="submit" class="btn btn-primary btn-lg w-100">
              <i class="fas fa-sign-in-alt"></i>
              Se connecter
            </button>
          </form>
          
          <div class="login-footer">
            <p class="text-muted">
              <strong>Compte par défaut :</strong><br>
              Email: admin@ecole.fr<br>
              Mot de passe: admin123
            </p>
          </div>
        </div>
      </div>
    `;
    
    document.body.innerHTML = loginHTML;
    
    // Ajouter les styles de connexion
    this.addLoginStyles();
    
    // Gérer la soumission du formulaire
    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleLogin();
    });
  }

  async handleLogin() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
      const result = await API.login(email, password);
      
      if (result.success) {
        this.currentUser = result.user;
        this.isAuthenticated = true;
        localStorage.setItem('auth_token', result.token);
        
        // Recharger la page pour afficher l'application
        location.reload();
      } else {
        this.showError('Email ou mot de passe incorrect');
      }
    } catch (error) {
      console.error('Erreur de connexion:', error);
      this.showError('Erreur de connexion');
    }
  }

  showMainApp() {
    // Afficher l'application principale
    document.querySelector('.app-container').style.display = 'flex';
    
    // Mettre à jour l'interface selon les permissions
    this.updateUIForUser();
    
    // Initialiser l'application
    if (window.app && !window.app.isInitialized) {
      window.app.initialize();
    }
  }

  updateUIForUser() {
    if (!this.currentUser) return;
    
    // Masquer/afficher les éléments selon les permissions
    const permissions = this.currentUser.permissions || 'read';
    const role = this.currentUser.role;
    
    // Éléments qui nécessitent des permissions d'écriture
    const writeElements = document.querySelectorAll('.btn-primary, .btn-success, .btn-warning');
    writeElements.forEach(el => {
      if (permissions === 'read' && !el.classList.contains('btn-secondary')) {
        el.style.display = 'none';
      }
    });
    
    // Éléments admin uniquement
    if (role !== 'admin') {
      const adminElements = document.querySelectorAll('[data-admin-only]');
      adminElements.forEach(el => el.style.display = 'none');
    }
    
    // Mettre à jour le nom d'utilisateur dans l'interface
    const userInfo = document.querySelector('.user-info');
    if (userInfo) {
      userInfo.innerHTML = `
        <span>${this.currentUser.first_name} ${this.currentUser.last_name}</span>
        <small>(${this.currentUser.role})</small>
      `;
    }
  }

  async logout() {
    try {
      await API.logout();
      localStorage.removeItem('auth_token');
      this.currentUser = null;
      this.isAuthenticated = false;
      location.reload();
    } catch (error) {
      console.error('Erreur de déconnexion:', error);
    }
  }

  showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'alert alert-danger login-error';
    errorDiv.innerHTML = `
      <i class="fas fa-exclamation-triangle"></i>
      <span>${message}</span>
    `;
    
    const form = document.querySelector('.login-form');
    form.insertBefore(errorDiv, form.firstChild);
    
    setTimeout(() => {
      errorDiv.remove();
    }, 5000);
  }

  addLoginStyles() {
    const styles = `
      <style>
        .login-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 2rem;
        }
        
        .login-card {
          background: white;
          border-radius: 1rem;
          box-shadow: 0 20px 40px rgba(0,0,0,0.1);
          padding: 3rem;
          width: 100%;
          max-width: 400px;
        }
        
        .login-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        
        .login-header .logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--primary-color);
          margin-bottom: 1rem;
        }
        
        .login-header h2 {
          color: var(--text-primary);
          font-weight: 600;
        }
        
        .login-form .form-group {
          margin-bottom: 1.5rem;
        }
        
        .login-footer {
          margin-top: 2rem;
          padding-top: 2rem;
          border-top: 1px solid var(--border-color);
          text-align: center;
        }
        
        .login-error {
          margin-bottom: 1rem;
        }
      </style>
    `;
    
    document.head.insertAdjacentHTML('beforeend', styles);
  }

  // Méthodes pour la gestion des utilisateurs (admin uniquement)
  async createUser(userData) {
    if (this.currentUser?.role !== 'admin') {
      throw new Error('Permissions insuffisantes');
    }
    return await API.createUser(userData);
  }

  async updateUser(userId, userData) {
    if (this.currentUser?.role !== 'admin') {
      throw new Error('Permissions insuffisantes');
    }
    return await API.updateUser(userId, userData);
  }

  async deleteUser(userId) {
    if (this.currentUser?.role !== 'admin') {
      throw new Error('Permissions insuffisantes');
    }
    return await API.deleteUser(userId);
  }

  async getUsers() {
    if (this.currentUser?.role !== 'admin') {
      throw new Error('Permissions insuffisantes');
    }
    return await API.getUsers();
  }

  async changePassword(currentPassword, newPassword) {
    return await API.changePassword(currentPassword, newPassword);
  }
}

// Instance globale
const authManager = new AuthManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AuthManager;
} else {
  window.AuthManager = AuthManager;
  window.authManager = authManager;
}
