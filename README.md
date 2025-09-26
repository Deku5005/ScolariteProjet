# Application de Gestion Scolaire

Une application complète de gestion scolaire développée avec Electron et MySQL, offrant une interface moderne et intuitive pour gérer les années scolaires, classes, élèves, paiements et transferts.

## 🚀 Fonctionnalités

### Gestion Multi-Années Scolaires
- Création et gestion de plusieurs années scolaires
- Conservation de l'historique complet (élèves, paiements, notes)
- Consultation de l'historique des élèves sur plusieurs années
- Activation/désactivation des années scolaires

### Gestion des Classes et Scolarité
- Création de classes avec définition des frais (scolarité, fournitures, cantine)
- Suivi des paiements par élève avec échelonnement
- Gestion des soldes et statuts (payé/non payé/en retard)
- Historique des paiements conservé d'année en année

### Transferts d'Élèves
- Transfert individuel d'un élève vers une autre classe
- Transfert en masse d'une classe entière
- Sélection individuelle ou multiple d'élèves
- Conservation de toutes les traces (paiements, notes, discipline)

### Tableau de Bord et Statistiques
- Vue d'ensemble avec statistiques en temps réel
- Graphiques interactifs (répartition par classe, statut des paiements)
- Alertes pour les paiements en retard
- Export des données en CSV/JSON

### Interface Utilisateur
- Design moderne et responsive
- Navigation intuitive avec sidebar
- Formulaires clairs et validation
- Modals pour les actions rapides

## 🛠️ Installation

### Prérequis
- Node.js (version 16 ou supérieure)
- MySQL (version 8.0 ou supérieure)
- Git

### Étapes d'installation

1. **Cloner le projet**
```bash
git clone <url-du-repo>
cd gestion-scolaire
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configurer MySQL**
```bash
# Créer une base de données MySQL
mysql -u root -p
CREATE DATABASE gestion_scolaire;
```

4. **Configurer la base de données**
Modifiez le fichier `src/main.js` pour ajuster la configuration de la base de données :
```javascript
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'votre_mot_de_passe', // Modifiez ici
  database: 'gestion_scolaire'
};
```

5. **Lancer l'application**
```bash
# Mode développement
npm run dev

# Mode production
npm start
```

## 📋 Structure du Projet

```
gestion-scolaire/
├── src/
│   ├── main.js                 # Processus principal Electron
│   ├── database/
│   │   └── database.js         # Gestion de la base de données
│   └── renderer/
│       ├── index.html          # Interface utilisateur
│       ├── styles/
│       │   ├── main.css        # Styles principaux
│       │   └── components.css  # Styles des composants
│       └── js/
│           ├── app.js          # Application principale
│           ├── api.js          # API pour la base de données
│           ├── utils.js        # Utilitaires
│           ├── navigation.js   # Gestion de la navigation
│           ├── modals.js       # Gestion des modals
│           ├── dashboard.js    # Tableau de bord
│           ├── school-years.js # Gestion des années scolaires
│           ├── classes.js      # Gestion des classes
│           ├── students.js     # Gestion des élèves
│           ├── payments.js     # Gestion des paiements
│           ├── transfers.js    # Gestion des transferts
│           └── teachers.js     # Gestion des enseignants
├── package.json
└── README.md
```

## 🗄️ Base de Données

L'application utilise MySQL avec les tables suivantes :

- **school_years** : Années scolaires
- **classes** : Classes avec frais associés
- **students** : Informations des élèves
- **payments** : Paiements et échéances
- **student_transfers** : Historique des transferts
- **teachers** : Enseignants
- **teacher_classes** : Assignation des enseignants aux classes
- **grades** : Notes des élèves
- **disciplinary_actions** : Actions disciplinaires

La base de données est automatiquement initialisée au premier lancement de l'application.

## 🎯 Utilisation

### Première Utilisation

1. **Lancer l'application** avec `npm start`
2. **Créer une année scolaire** dans la section "Années scolaires"
3. **Activer l'année scolaire** en cliquant sur le bouton d'activation
4. **Créer des classes** avec leurs frais associés
5. **Ajouter des élèves** aux classes
6. **Générer les paiements** automatiquement pour chaque classe

### Navigation

- **Tableau de bord** : Vue d'ensemble avec statistiques
- **Années scolaires** : Gestion des années académiques
- **Classes** : Gestion des classes et frais
- **Élèves** : Gestion des élèves et informations
- **Paiements** : Suivi des paiements et échéances
- **Transferts** : Transferts d'élèves entre classes
- **Enseignants** : Gestion du personnel enseignant

### Raccourcis Clavier

- **Ctrl+N** : Créer un nouvel élément (selon la page active)
- **Ctrl+F** : Rechercher
- **Escape** : Fermer les modals

## 🔧 Configuration

### Variables d'Environnement

Créez un fichier `.env` à la racine du projet :
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=votre_mot_de_passe
DB_NAME=gestion_scolaire
```

### Personnalisation

- **Couleurs** : Modifiez les variables CSS dans `src/renderer/styles/main.css`
- **Frais par défaut** : Ajustez les valeurs dans `src/renderer/js/classes.js`
- **Matières** : Modifiez la liste dans `src/renderer/js/teachers.js`

## 📦 Build et Distribution

### Build pour Production

```bash
# Windows
npm run build-win

# macOS
npm run build-mac

# Linux
npm run build-linux

# Toutes les plateformes
npm run build
```

Les fichiers exécutables seront générés dans le dossier `dist/`.

## 🐛 Dépannage

### Problèmes Courants

1. **Erreur de connexion MySQL**
   - Vérifiez que MySQL est démarré
   - Vérifiez les identifiants dans `src/main.js`
   - Assurez-vous que la base de données existe

2. **Interface ne se charge pas**
   - Vérifiez la console pour les erreurs JavaScript
   - Redémarrez l'application
   - Vérifiez que tous les fichiers sont présents

3. **Graphiques ne s'affichent pas**
   - Vérifiez que Chart.js est chargé
   - Vérifiez la console pour les erreurs
   - Assurez-vous qu'une année scolaire est sélectionnée

### Logs

Les logs de l'application sont affichés dans la console du processus principal. Pour les voir :
- Mode développement : Console du terminal
- Mode production : Outils de développement (F12)

## 🤝 Contribution

1. Fork le projet
2. Créez une branche pour votre fonctionnalité (`git checkout -b feature/nouvelle-fonctionnalite`)
3. Committez vos changements (`git commit -m 'Ajout d'une nouvelle fonctionnalité'`)
4. Push vers la branche (`git push origin feature/nouvelle-fonctionnalite`)
5. Ouvrez une Pull Request

## 📝 Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 📞 Support

Pour toute question ou problème :
- Ouvrez une issue sur GitHub
- Consultez la documentation
- Vérifiez les logs d'erreur

## 🔄 Mises à Jour

Pour mettre à jour l'application :
1. Sauvegardez vos données (export depuis l'interface)
2. Téléchargez la nouvelle version
3. Remplacez les fichiers
4. Relancez l'application

---

**Développé avec ❤️ pour simplifier la gestion scolaire**
