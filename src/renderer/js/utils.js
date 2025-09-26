// Utilitaires généraux
class Utils {
  // Formatage des dates
  static formatDate(date, format = 'DD/MM/YYYY') {
    if (!date) return '';
    
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    
    switch (format) {
      case 'DD/MM/YYYY':
        return `${day}/${month}/${year}`;
      case 'YYYY-MM-DD':
        return `${year}-${month}-${day}`;
      case 'DD/MM/YYYY HH:mm':
        return `${day}/${month}/${year} ${hours}:${minutes}`;
      default:
        return d.toLocaleDateString();
    }
  }

  // Formatage des montants
  static formatCurrency(amount) {
    if (!amount && amount !== 0) return '0,00 FCFA';
    const formatted = new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(amount));
    return `${formatted} FCFA`;
  }

  // Validation d'email
  static isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Validation de téléphone
  static isValidPhone(phone) {
    const phoneRegex = /^[+]?[\d\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone);
  }

  // Génération d'ID unique
  static generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Debounce pour les recherches
  static debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  // Copier dans le presse-papiers
  static async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.error('Erreur lors de la copie:', err);
      return false;
    }
  }

  // Confirmation de suppression
  static async confirmDelete(itemName = 'cet élément') {
    return new Promise((resolve) => {
      const confirmed = confirm(`Êtes-vous sûr de vouloir supprimer ${itemName} ?`);
      resolve(confirmed);
    });
  }

  // Formatage des noms
  static formatName(firstName, lastName) {
    return `${firstName} ${lastName}`.trim();
  }

  // Calcul de l'âge
  static calculateAge(birthDate) {
    if (!birthDate) return null;
    
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  }

  // Statut des paiements
  static getPaymentStatus(payment) {
    const today = new Date();
    const dueDate = new Date(payment.due_date);
    
    if (payment.status === 'paid') {
      return 'paid';
    } else if (dueDate < today) {
      return 'overdue';
    } else {
      return 'pending';
    }
  }

  // Couleur selon le statut
  static getStatusColor(status) {
    switch (status) {
      case 'paid':
      case 'success':
      case 'active':
        return 'success';
      case 'pending':
      case 'warning':
        return 'warning';
      case 'overdue':
      case 'danger':
      case 'inactive':
        return 'danger';
      default:
        return 'secondary';
    }
  }

  // Export des données en CSV
  static exportToCSV(data, filename) {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => {
        const value = row[header];
        return typeof value === 'string' && value.includes(',') 
          ? `"${value}"` 
          : value;
      }).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Pagination
  static paginate(array, page, limit) {
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    
    return {
      data: array.slice(startIndex, endIndex),
      total: array.length,
      page: page,
      limit: limit,
      totalPages: Math.ceil(array.length / limit),
      hasNext: endIndex < array.length,
      hasPrev: page > 1
    };
  }

  // Tri des données
  static sortData(data, key, direction = 'asc') {
    return data.sort((a, b) => {
      let aVal = a[key];
      let bVal = b[key];
      
      // Gestion des dates
      if (key.includes('date') || key.includes('Date')) {
        aVal = new Date(aVal);
        bVal = new Date(bVal);
      }
      
      // Gestion des nombres
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return direction === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      // Gestion des chaînes
      aVal = String(aVal).toLowerCase();
      bVal = String(bVal).toLowerCase();
      
      if (direction === 'asc') {
        return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      } else {
        return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
      }
    });
  }

  // Recherche dans les données
  static searchData(data, query, fields) {
    if (!query) return data;
    
    const searchTerm = query.toLowerCase();
    return data.filter(item => {
      return fields.some(field => {
        const value = item[field];
        return value && String(value).toLowerCase().includes(searchTerm);
      });
    });
  }
}

// Gestionnaire d'erreurs global
window.addEventListener('error', (event) => {
  console.error('Erreur JavaScript:', event.error);
  // Ici on pourrait ajouter un système de notification d'erreur
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Promesse rejetée:', event.reason);
  // Ici on pourrait ajouter un système de notification d'erreur
});

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Utils;
} else {
  window.Utils = Utils;
}
