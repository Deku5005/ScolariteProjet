const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const Database = require('./database/database');

let mainWindow;
let db;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, '../assets/icon.png'),
    titleBarStyle: 'default',
    show: false
  });

  mainWindow.loadFile('src/renderer/index.html');

  // Afficher la fenêtre une fois prête
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    // Ouvrir les outils de développement en mode dev
    if (process.argv.includes('--dev')) {
      mainWindow.webContents.openDevTools();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Initialiser la base de données
async function initializeDatabase() {
  try {
    db = new Database();
    await db.connect();
    console.log('Base de données connectée avec succès');
  } catch (error) {
    console.error('Erreur de connexion à la base de données:', error);
    dialog.showErrorBox('Erreur de connexion', 
      'Impossible de se connecter à la base de données SQLite.');
  }
}

// Gestionnaires IPC pour la communication avec le renderer
ipcMain.handle('db-query', async (event, query, params = []) => {
  try {
    return await db.query(query, params);
  } catch (error) {
    console.error('Erreur de requête:', error);
    throw error;
  }
});

ipcMain.handle('db-transaction', async (event, queries) => {
  try {
    return await db.transaction(queries);
  } catch (error) {
    console.error('Erreur de transaction:', error);
    throw error;
  }
});

// Gestionnaires pour les années scolaires
ipcMain.handle('create-school-year', async (event, yearData) => {
  try {
    return await db.createSchoolYear(yearData);
  } catch (error) {
    console.error('Erreur création année scolaire:', error);
    throw error;
  }
});

ipcMain.handle('get-school-years', async () => {
  try {
    return await db.getSchoolYears();
  } catch (error) {
    console.error('Erreur récupération années scolaires:', error);
    throw error;
  }
});

// Gestionnaires pour les classes
ipcMain.handle('create-class', async (event, classData) => {
  try {
    return await db.createClass(classData);
  } catch (error) {
    console.error('Erreur création classe:', error);
    throw error;
  }
});

ipcMain.handle('get-classes', async (event, schoolYearId) => {
  try {
    return await db.getClasses(schoolYearId);
  } catch (error) {
    console.error('Erreur récupération classes:', error);
    throw error;
  }
});

// Gestionnaires pour les élèves
ipcMain.handle('create-student', async (event, studentData) => {
  try {
    return await db.createStudent(studentData);
  } catch (error) {
    console.error('Erreur création élève:', error);
    throw error;
  }
});

ipcMain.handle('get-students', async (event, classId) => {
  try {
    return await db.getStudents(classId);
  } catch (error) {
    console.error('Erreur récupération élèves:', error);
    throw error;
  }
});

// Gestionnaires pour les paiements
ipcMain.handle('create-payment', async (event, paymentData) => {
  try {
    return await db.createPayment(paymentData);
  } catch (error) {
    console.error('Erreur création paiement:', error);
    throw error;
  }
});

ipcMain.handle('get-payments', async (event, studentId) => {
  try {
    return await db.getPayments(studentId);
  } catch (error) {
    console.error('Erreur récupération paiements:', error);
    throw error;
  }
});

ipcMain.handle('create-payment-transaction', async (event, transactionData) => {
  try {
    return await db.createPaymentTransaction(transactionData);
  } catch (error) {
    console.error('Erreur création transaction paiement:', error);
    throw error;
  }
});

ipcMain.handle('get-payment-transactions', async (event, paymentId) => {
  try {
    return await db.getPaymentTransactions(paymentId);
  } catch (error) {
    console.error('Erreur récupération transactions paiement:', error);
    throw error;
  }
});

// Gestionnaires pour les transferts
ipcMain.handle('transfer-student', async (event, transferData) => {
  try {
    return await db.transferStudent(transferData);
  } catch (error) {
    console.error('Erreur transfert élève:', error);
    throw error;
  }
});

ipcMain.handle('transfer-class', async (event, transferData) => {
  try {
    return await db.transferClass(transferData);
  } catch (error) {
    console.error('Erreur transfert classe:', error);
    throw error;
  }
});

// Gestionnaires pour les statistiques
ipcMain.handle('get-dashboard-stats', async (event, schoolYearId) => {
  try {
    return await db.getDashboardStats(schoolYearId);
  } catch (error) {
    console.error('Erreur récupération statistiques:', error);
    throw error;
  }
});

// Gestionnaires d'authentification
ipcMain.handle('auth-login', async (event, { email, password }) => {
  try {
    return await db.login(email, password);
  } catch (error) {
    console.error('Erreur de connexion:', error);
    throw error;
  }
});

ipcMain.handle('auth-logout', async (event) => {
  try {
    return { success: true };
  } catch (error) {
    console.error('Erreur de déconnexion:', error);
    throw error;
  }
});

ipcMain.handle('auth-verify-token', async (event, token) => {
  try {
    return await db.verifyToken(token);
  } catch (error) {
    console.error('Erreur vérification token:', error);
    throw error;
  }
});

ipcMain.handle('auth-change-password', async (event, { currentPassword, newPassword }) => {
  try {
    return await db.changePassword(currentPassword, newPassword);
  } catch (error) {
    console.error('Erreur changement mot de passe:', error);
    throw error;
  }
});

// Gestionnaires de gestion des utilisateurs (admin uniquement)
ipcMain.handle('auth-create-user', async (event, userData) => {
  try {
    return await db.createUser(userData);
  } catch (error) {
    console.error('Erreur création utilisateur:', error);
    throw error;
  }
});

ipcMain.handle('auth-update-user', async (event, { userId, userData }) => {
  try {
    return await db.updateUser(userId, userData);
  } catch (error) {
    console.error('Erreur mise à jour utilisateur:', error);
    throw error;
  }
});

ipcMain.handle('auth-delete-user', async (event, userId) => {
  try {
    return await db.deleteUser(userId);
  } catch (error) {
    console.error('Erreur suppression utilisateur:', error);
    throw error;
  }
});

ipcMain.handle('auth-get-users', async (event) => {
  try {
    return await db.getUsers();
  } catch (error) {
    console.error('Erreur récupération utilisateurs:', error);
    throw error;
  }
});

// Gestionnaires pour les emplois du temps
ipcMain.handle('create-schedule', async (event, scheduleData) => {
  try {
    return await db.createSchedule(scheduleData);
  } catch (error) {
    console.error('Erreur création emploi du temps:', error);
    throw error;
  }
});

ipcMain.handle('get-schedules', async (event, schoolYearId) => {
  try {
    return await db.getSchedules(schoolYearId);
  } catch (error) {
    console.error('Erreur récupération emplois du temps:', error);
    throw error;
  }
});

ipcMain.handle('update-schedule', async (event, { scheduleId, scheduleData }) => {
  try {
    return await db.updateSchedule(scheduleId, scheduleData);
  } catch (error) {
    console.error('Erreur mise à jour emploi du temps:', error);
    throw error;
  }
});

ipcMain.handle('delete-schedule', async (event, scheduleId) => {
  try {
    return await db.deleteSchedule(scheduleId);
  } catch (error) {
    console.error('Erreur suppression emploi du temps:', error);
    throw error;
  }
});

// Gestionnaires pour les bulletins
ipcMain.handle('create-report-card', async (event, reportCardData) => {
  try {
    return await db.createReportCard(reportCardData);
  } catch (error) {
    console.error('Erreur création bulletin:', error);
    throw error;
  }
});

ipcMain.handle('get-report-cards', async (event, { schoolYearId, semester }) => {
  try {
    return await db.getReportCards(schoolYearId, semester);
  } catch (error) {
    console.error('Erreur récupération bulletins:', error);
    throw error;
  }
});

ipcMain.handle('update-report-card', async (event, { reportCardId, reportCardData }) => {
  try {
    return await db.updateReportCard(reportCardId, reportCardData);
  } catch (error) {
    console.error('Erreur mise à jour bulletin:', error);
    throw error;
  }
});

ipcMain.handle('publish-report-card', async (event, reportCardId) => {
  try {
    return await db.publishReportCard(reportCardId);
  } catch (error) {
    console.error('Erreur publication bulletin:', error);
    throw error;
  }
});

app.whenReady().then(async () => {
  await initializeDatabase();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  if (db) {
    await db.disconnect();
  }
});
