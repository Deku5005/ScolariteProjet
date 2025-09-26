// Gestionnaire des emplois du temps
class ScheduleManager {
  constructor() {
    this.currentSchoolYear = null;
    this.schedules = [];
  }

  init() {
    this.setupEventListeners();
  }

  setupEventListeners() {
    // Événements pour les boutons
    document.addEventListener('click', (e) => {
      if (e.target.matches('[data-action="add-schedule"]')) {
        this.showAddScheduleModal();
      } else if (e.target.matches('[data-action="edit-schedule"]')) {
        const scheduleId = e.target.dataset.scheduleId;
        this.showEditScheduleModal(scheduleId);
      } else if (e.target.matches('[data-action="delete-schedule"]')) {
        const scheduleId = e.target.dataset.scheduleId;
        this.deleteSchedule(scheduleId);
      } else if (e.target.matches('[data-action="view-schedule"]')) {
        const classId = e.target.dataset.classId;
        this.viewClassSchedule(classId);
      }
    });
  }

  async loadData(schoolYearId) {
    this.currentSchoolYear = schoolYearId;
    try {
      this.schedules = await API.query(`
        SELECT s.*, c.name as class_name, c.level, t.first_name, t.last_name
        FROM schedules s
        JOIN classes c ON s.class_id = c.id
        JOIN teachers t ON s.teacher_id = t.id
        WHERE s.school_year_id = ?
        ORDER BY s.day_of_week, s.start_time
      `, [schoolYearId]);

      this.renderScheduleGrid();
    } catch (error) {
      console.error('Erreur lors du chargement des emplois du temps:', error);
      navigationManager.showError('Impossible de charger les emplois du temps');
    }
  }

  renderScheduleGrid() {
    const container = document.getElementById('schedules-content');
    if (!container) return;

    // Créer la grille des emplois du temps
    const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
    const timeSlots = this.generateTimeSlots();

    let html = `
      <div class="schedule-header">
        <h3>Emplois du temps - Année scolaire ${this.currentSchoolYear}</h3>
        <button class="btn btn-primary" data-action="add-schedule">
          <i class="fas fa-plus"></i> Ajouter un cours
        </button>
      </div>
      
      <div class="schedule-grid">
        <div class="schedule-time-column">
          <div class="time-header">Heures</div>
          ${timeSlots.map(time => `<div class="time-slot">${time}</div>`).join('')}
        </div>
        
        ${days.map((day, dayIndex) => `
          <div class="schedule-day-column">
            <div class="day-header">${day}</div>
            <div class="day-slots">
              ${timeSlots.map((time, timeIndex) => `
                <div class="schedule-slot" data-day="${dayIndex + 1}" data-time="${timeIndex}">
                  ${this.getScheduleForSlot(dayIndex + 1, timeIndex)}
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    container.innerHTML = html;
  }

  generateTimeSlots() {
    const slots = [];
    for (let hour = 8; hour <= 17; hour++) {
      slots.push(`${hour.toString().padStart(2, '0')}:00`);
      if (hour < 17) {
        slots.push(`${hour.toString().padStart(2, '0')}:30`);
      }
    }
    return slots;
  }

  getScheduleForSlot(dayOfWeek, timeIndex) {
    const timeSlots = this.generateTimeSlots();
    const currentTime = timeSlots[timeIndex];
    const nextTime = timeSlots[timeIndex + 1] || '18:00';

    const schedule = this.schedules.find(s => 
      s.day_of_week === dayOfWeek && 
      s.start_time <= currentTime && 
      s.end_time > currentTime
    );

    if (schedule) {
      return `
        <div class="schedule-item" data-schedule-id="${schedule.id}">
          <div class="schedule-subject">${schedule.subject}</div>
          <div class="schedule-class">${schedule.class_name}</div>
          <div class="schedule-teacher">${schedule.first_name} ${schedule.last_name}</div>
          ${schedule.room ? `<div class="schedule-room">${schedule.room}</div>` : ''}
          <div class="schedule-actions">
            <button class="btn btn-sm btn-outline-primary" data-action="edit-schedule" data-schedule-id="${schedule.id}">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn btn-sm btn-outline-danger" data-action="delete-schedule" data-schedule-id="${schedule.id}">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      `;
    }

    return '';
  }

  async showAddScheduleModal() {
    try {
      const [classes, teachers] = await Promise.all([
        API.getClasses(this.currentSchoolYear),
        API.query('SELECT * FROM teachers WHERE is_active = TRUE ORDER BY last_name, first_name')
      ]);

      const modal = new Modal('Ajouter un cours', `
        <form id="schedule-form">
          <div class="form-group">
            <label class="form-label" for="schedule-class">Classe</label>
            <select id="schedule-class" class="form-select" required>
              <option value="">Sélectionner une classe</option>
              ${classes.map(c => `<option value="${c.id}">${c.level} - ${c.name}</option>`).join('')}
            </select>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="schedule-teacher">Enseignant</label>
            <select id="schedule-teacher" class="form-select" required>
              <option value="">Sélectionner un enseignant</option>
              ${teachers.map(t => `<option value="${t.id}">${t.first_name} ${t.last_name}</option>`).join('')}
            </select>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="schedule-subject">Matière</label>
            <input type="text" id="schedule-subject" class="form-input" required placeholder="Ex: Mathématiques">
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="schedule-day">Jour</label>
              <select id="schedule-day" class="form-select" required>
                <option value="1">Lundi</option>
                <option value="2">Mardi</option>
                <option value="3">Mercredi</option>
                <option value="4">Jeudi</option>
                <option value="5">Vendredi</option>
                <option value="6">Samedi</option>
                <option value="7">Dimanche</option>
              </select>
            </div>
            
            <div class="form-group">
              <label class="form-label" for="schedule-start-time">Heure de début</label>
              <input type="time" id="schedule-start-time" class="form-input" required>
            </div>
            
            <div class="form-group">
              <label class="form-label" for="schedule-end-time">Heure de fin</label>
              <input type="time" id="schedule-end-time" class="form-input" required>
            </div>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="schedule-room">Salle (optionnel)</label>
            <input type="text" id="schedule-room" class="form-input" placeholder="Ex: Salle 101">
          </div>
        </form>
      `, [
        { text: 'Annuler', class: 'btn-secondary', action: 'close' },
        { text: 'Enregistrer', class: 'btn-primary', action: 'save' }
      ]);

      modal.show();

      // Gérer la sauvegarde
      modal.onAction('save', () => {
        this.saveSchedule();
      });
    } catch (error) {
      console.error('Erreur lors de l\'ouverture du modal:', error);
      navigationManager.showError('Erreur lors de l\'ouverture du formulaire');
    }
  }

  async saveSchedule() {
    try {
      const form = document.getElementById('schedule-form');
      const formData = new FormData(form);

      const scheduleData = {
        class_id: document.getElementById('schedule-class').value,
        teacher_id: document.getElementById('schedule-teacher').value,
        subject: document.getElementById('schedule-subject').value,
        day_of_week: parseInt(document.getElementById('schedule-day').value),
        start_time: document.getElementById('schedule-start-time').value,
        end_time: document.getElementById('schedule-end-time').value,
        room: document.getElementById('schedule-room').value || null,
        school_year_id: this.currentSchoolYear
      };

      await API.runQuery(`
        INSERT INTO schedules (class_id, teacher_id, subject, day_of_week, start_time, end_time, room, school_year_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        scheduleData.class_id,
        scheduleData.teacher_id,
        scheduleData.subject,
        scheduleData.day_of_week,
        scheduleData.start_time,
        scheduleData.end_time,
        scheduleData.room,
        scheduleData.school_year_id
      ]);

      modal.close();
      await this.loadData(this.currentSchoolYear);
      navigationManager.showSuccess('Emploi du temps ajouté avec succès');
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      navigationManager.showError('Erreur lors de la sauvegarde de l\'emploi du temps');
    }
  }

  async deleteSchedule(scheduleId) {
    try {
      const confirmed = await navigationManager.confirm('Êtes-vous sûr de vouloir supprimer ce cours ?');
      if (!confirmed) return;

      await API.runQuery('DELETE FROM schedules WHERE id = ?', [scheduleId]);
      await this.loadData(this.currentSchoolYear);
      navigationManager.showSuccess('Cours supprimé avec succès');
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      navigationManager.showError('Erreur lors de la suppression du cours');
    }
  }
}

// Instance globale
const scheduleManager = new ScheduleManager();

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ScheduleManager;
} else {
  window.ScheduleManager = ScheduleManager;
  window.scheduleManager = scheduleManager;
}
