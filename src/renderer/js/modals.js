// Gestionnaire de modals
class ModalManager {
  constructor() {
    this.currentModal = null;
    this.overlay = document.getElementById('modal-overlay');
    this.modal = document.getElementById('modal');
    this.title = document.getElementById('modal-title');
    this.body = document.getElementById('modal-body');
    this.footer = document.getElementById('modal-footer');
    this.closeBtn = document.getElementById('modal-close');
    this.cancelBtn = document.getElementById('modal-cancel');
    this.saveBtn = document.getElementById('modal-save');
    
    this.init();
  }

  init() {
    // Événements de fermeture
    this.closeBtn.addEventListener('click', () => this.close());
    this.cancelBtn.addEventListener('click', () => this.close());
    
    // Fermeture en cliquant sur l'overlay
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) {
        this.close();
      }
    });
    
    // Fermeture avec Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.currentModal) {
        this.close();
      }
    });
  }

  open(title, content, options = {}) {
    this.title.textContent = title;
    this.body.innerHTML = content;
    
    // Configuration des boutons
    this.cancelBtn.textContent = options.cancelText || 'Annuler';
    this.saveBtn.textContent = options.saveText || 'Enregistrer';
    
    // Gestion de la visibilité des boutons
    this.cancelBtn.style.display = options.hideCancel ? 'none' : 'inline-flex';
    this.saveBtn.style.display = options.hideSave ? 'none' : 'inline-flex';
    
    // Classes CSS pour les boutons
    this.saveBtn.className = `btn ${options.saveClass || 'btn-primary'}`;
    
    // Callbacks
    this.cancelCallback = options.onCancel;
    this.saveCallback = options.onSave;
    
    // Événements
    this.cancelBtn.onclick = () => {
      if (this.cancelCallback) {
        this.cancelCallback();
      }
      this.close();
    };
    
    this.saveBtn.onclick = () => {
      if (this.saveCallback) {
        this.saveCallback();
      }
    };
    
    this.currentModal = true;
    this.overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    // Focus sur le premier input
    setTimeout(() => {
      const firstInput = this.modal.querySelector('input, select, textarea');
      if (firstInput) {
        firstInput.focus();
      }
    }, 100);
  }

  close() {
    this.currentModal = null;
    this.overlay.classList.remove('active');
    document.body.style.overflow = '';
    this.body.innerHTML = '';
  }

  // Méthodes pour créer des formulaires spécifiques
  createSchoolYearForm(data = {}) {
    const isEdit = !!data.id;
    const title = isEdit ? 'Modifier l\'année scolaire' : 'Nouvelle année scolaire';
    
    const content = `
      <form id="school-year-form">
        <div class="form-group">
          <label class="form-label" for="year-name">Nom de l'année *</label>
          <input type="text" id="year-name" class="form-input" value="${data.name || ''}" required>
          <div class="form-help">Ex: 2023-2024</div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="start-date">Date de début *</label>
          <input type="date" id="start-date" class="form-input" value="${data.start_date || ''}" required>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="end-date">Date de fin *</label>
          <input type="date" id="end-date" class="form-input" value="${data.end_date || ''}" required>
        </div>
        
        <div class="form-group">
          <label class="form-label">
            <input type="checkbox" id="is-active" ${data.is_active ? 'checked' : ''}>
            Année scolaire active
          </label>
          <div class="form-help">Une seule année peut être active à la fois</div>
        </div>
      </form>
    `;
    
    this.open(title, content, {
      onSave: () => this.saveSchoolYear(data.id),
      saveText: isEdit ? 'Modifier' : 'Créer'
    });
  }

  createClassForm(data = {}, schoolYearId) {
    const isEdit = !!data.id;
    const title = isEdit ? 'Modifier la classe' : 'Nouvelle classe';
    
    const content = `
      <form id="class-form">
        <div class="form-group">
          <label class="form-label" for="class-name">Nom de la classe *</label>
          <input type="text" id="class-name" class="form-input" value="${data.name || ''}" required>
          <div class="form-help">Ex: 6ème A, Terminale S</div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="class-level">Niveau *</label>
          <select id="class-level" class="form-select" required>
            <option value="">Sélectionner un niveau</option>
            <option value="6ème" ${data.level === '6ème' ? 'selected' : ''}>6ème</option>
            <option value="5ème" ${data.level === '5ème' ? 'selected' : ''}>5ème</option>
            <option value="4ème" ${data.level === '4ème' ? 'selected' : ''}>4ème</option>
            <option value="3ème" ${data.level === '3ème' ? 'selected' : ''}>3ème</option>
            <option value="2nde" ${data.level === '2nde' ? 'selected' : ''}>2nde</option>
            <option value="1ère" ${data.level === '1ère' ? 'selected' : ''}>1ère</option>
            <option value="Terminale" ${data.level === 'Terminale' ? 'selected' : ''}>Terminale</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="tuition-fee">Frais de scolarité (FCFA)</label>
          <input type="text" id="tuition-fee" class="form-input" inputmode="decimal" pattern="[0-9]+([\.,][0-9]{1,2})?" value="${data.tuition_fee || 0}">
        </div>
        
        <div class="form-group">
          <label class="form-label" for="supplies-fee">Frais de fournitures (FCFA)</label>
          <input type="text" id="supplies-fee" class="form-input" inputmode="decimal" pattern="[0-9]+([\.,][0-9]{1,2})?" value="${data.supplies_fee || 0}">
        </div>
        
        <div class="form-group">
          <label class="form-label" for="canteen-fee">Frais de cantine (FCFA)</label>
          <input type="text" id="canteen-fee" class="form-input" inputmode="decimal" pattern="[0-9]+([\.,][0-9]{1,2})?" value="${data.canteen_fee || 0}">
        </div>
        
        <div class="form-group">
          <label class="form-label" for="max-students">Nombre maximum d'élèves</label>
          <input type="number" id="max-students" class="form-input" value="${data.max_students || 40}">
        </div>
      </form>
    `;
    
    this.open(title, content, {
      onSave: () => this.saveClass(data.id, schoolYearId),
      saveText: isEdit ? 'Modifier' : 'Créer'
    });
  }

  createStudentForm(data = {}, classId) {
    const isEdit = !!data.id;
    const title = isEdit ? 'Modifier l\'élève' : 'Nouvel élève';
    
    const content = `
      <form id="student-form">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label class="form-label" for="first-name">Prénom *</label>
            <input type="text" id="first-name" class="form-input" value="${data.first_name || ''}" required autofocus>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="last-name">Nom *</label>
            <input type="text" id="last-name" class="form-input" value="${data.last_name || ''}" required>
          </div>
        </div>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label class="form-label" for="date-of-birth">Date de naissance</label>
            <input type="date" id="date-of-birth" class="form-input" value="${data.date_of_birth || ''}">
          </div>
          
          <div class="form-group">
            <label class="form-label" for="gender">Sexe *</label>
            <select id="gender" class="form-select" required>
              <option value="">Sélectionner</option>
              <option value="M" ${data.gender === 'M' ? 'selected' : ''}>Masculin</option>
              <option value="F" ${data.gender === 'F' ? 'selected' : ''}>Féminin</option>
            </select>
          </div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="parent-name">Nom du parent/tuteur</label>
          <input type="text" id="parent-name" class="form-input" value="${data.parent_name || ''}">
        </div>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="form-group">
            <label class="form-label" for="parent-phone">Téléphone</label>
            <input type="tel" id="parent-phone" class="form-input" value="${data.parent_phone || ''}">
          </div>
          
          <div class="form-group">
            <label class="form-label" for="parent-email">Email</label>
            <input type="email" id="parent-email" class="form-input" value="${data.parent_email || ''}">
          </div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="address">Adresse</label>
          <textarea id="address" class="form-textarea" rows="3">${data.address || ''}</textarea>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="enrollment-date">Date d'inscription *</label>
          <input type="date" id="enrollment-date" class="form-input" value="${data.enrollment_date || Utils.formatDate(new Date(), 'YYYY-MM-DD')}" required>
        </div>
      </form>
    `;
    
    this.open(title, content, {
      onSave: () => this.saveStudent(data.id, classId),
      saveText: isEdit ? 'Modifier' : 'Créer'
    });
  }

  createPaymentForm(data = {}, studentId) {
    const isEdit = !!data.id;
    const title = isEdit ? 'Modifier le paiement' : 'Nouveau paiement';
    
    const content = `
      <form id="payment-form">
        <div class="form-group">
          <label class="form-label" for="payment-type">Type de paiement *</label>
          <select id="payment-type" class="form-select" required>
            <option value="">Sélectionner</option>
            <option value="tuition" ${data.payment_type === 'tuition' ? 'selected' : ''}>Scolarité</option>
            <option value="supplies" ${data.payment_type === 'supplies' ? 'selected' : ''}>Fournitures</option>
            <option value="canteen" ${data.payment_type === 'canteen' ? 'selected' : ''}>Cantine</option>
          </select>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="payment-amount">Montant (FCFA) *</label>
          <input type="text" id="payment-amount" class="form-input" inputmode="decimal" pattern="[0-9]+([\.,][0-9]{1,2})?" value="${data.amount || ''}" required>
          <div class="form-help">Utilisez une virgule ou un point pour les décimales</div>
          <div class="form-help" id="payment-summary"></div>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="due-date">Date d'échéance *</label>
          <input type="date" id="due-date" class="form-input" value="${data.due_date || ''}" required>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="payment-status">Statut</label>
          <select id="payment-status" class="form-select">
            <option value="pending" ${data.status === 'pending' ? 'selected' : ''}>En attente</option>
            <option value="paid" ${data.status === 'paid' ? 'selected' : ''}>Payé</option>
            <option value="overdue" ${data.status === 'overdue' ? 'selected' : ''}>En retard</option>
          </select>
        </div>
        
        <div class="form-group" id="payment-method-group" style="display: none;">
          <label class="form-label" for="payment-method">Mode de paiement</label>
          <select id="payment-method" class="form-select">
            <option value="">Sélectionner</option>
            <option value="cash" ${data.payment_method === 'cash' ? 'selected' : ''}>Espèces</option>
            <option value="check" ${data.payment_method === 'check' ? 'selected' : ''}>Chèque</option>
            <option value="transfer" ${data.payment_method === 'transfer' ? 'selected' : ''}>Virement</option>
            <option value="other" ${data.payment_method === 'other' ? 'selected' : ''}>Autre</option>
          </select>
        </div>
        
        <div class="form-group" id="paid-date-group" style="display: none;">
          <label class="form-label" for="paid-date">Date de paiement</label>
          <input type="date" id="paid-date" class="form-input" value="${data.paid_date || ''}">
        </div>
        
        <div class="form-group">
          <label class="form-label" for="payment-reference">Référence</label>
          <input type="text" id="payment-reference" class="form-input" value="${data.reference || ''}">
        </div>
        
        <div class="form-group">
          <label class="form-label" for="payment-notes">Notes</label>
          <textarea id="payment-notes" class="form-textarea" rows="3">${data.notes || ''}</textarea>
        </div>
      </form>
    `;
    
    // Ouvrir le modal en premier pour injecter le contenu dans le DOM
    this.open(title, content, {
      // Déléguer l'action de sauvegarde à modalManager.savePayment pour permettre
      // aux modules (payments.js) de surcharger le comportement
      onSave: () => modalManager.savePayment(data.id, studentId),
      saveText: isEdit ? 'Modifier' : 'Créer'
    });
    
    // Puis attacher les écouteurs une fois le contenu présent dans le DOM
    const statusSelect = this.modal.querySelector('#payment-status');
    const methodGroup = this.modal.querySelector('#payment-method-group');
    const dateGroup = this.modal.querySelector('#paid-date-group');
    
    if (statusSelect && methodGroup && dateGroup) {
      const togglePaymentFields = () => {
        const status = statusSelect.value;
        methodGroup.style.display = status === 'paid' ? 'block' : 'none';
        dateGroup.style.display = status === 'paid' ? 'block' : 'none';
      };
      statusSelect.addEventListener('change', togglePaymentFields);
      togglePaymentFields(); // Initialisation
    }
  }

  createTransferForm(type = 'student') {
    const title = type === 'student' ? 'Transfert d\'élève' : 'Transfert de classe';
    
    const content = `
      <form id="transfer-form">
        <div class="form-group">
          <label class="form-label" for="transfer-date">Date de transfert *</label>
          <input type="date" id="transfer-date" class="form-input" value="${Utils.formatDate(new Date(), 'YYYY-MM-DD')}" required>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="transfer-reason">Motif du transfert</label>
          <textarea id="transfer-reason" class="form-textarea" rows="3" placeholder="Raison du transfert..."></textarea>
        </div>
        
        <div id="transfer-content">
          <!-- Le contenu sera ajouté dynamiquement selon le type -->
        </div>
      </form>
    `;
    
    this.open(title, content, {
      onSave: () => this.saveTransfer(type),
      saveText: 'Transférer'
    });
    
    // Le contenu spécifique sera ajouté par les modules correspondants
    return document.getElementById('transfer-content');
  }

  // Méthodes de sauvegarde (seront implémentées dans les modules correspondants)
  saveSchoolYear(id) {
    // À implémenter dans school-years.js
    console.log('Sauvegarde année scolaire:', id);
  }

  saveClass(id, schoolYearId) {
    // À implémenter dans classes.js
    console.log('Sauvegarde classe:', id, schoolYearId);
  }

  saveStudent(id, classId) {
    // À implémenter dans students.js
    console.log('Sauvegarde élève:', id, classId);
  }

  savePayment(id, studentId) {
    // À implémenter dans payments.js
    console.log('Sauvegarde paiement:', id, studentId);
  }

  saveTransfer(type) {
    // À implémenter dans transfers.js
    console.log('Sauvegarde transfert:', type);
  }
}

// Instance globale
const modalManager = new ModalManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ModalManager;
} else {
  window.ModalManager = ModalManager;
  window.modalManager = modalManager;
}
