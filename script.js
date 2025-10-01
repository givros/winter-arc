// Winter Arc - Application de suivi des habitudes
class WinterArcApp {
    constructor() {
        this.startDate = new Date('2025-10-01');
        this.endDate = new Date('2026-01-01');
        // Date système par défaut (sera remplacée par l'heure réseau si dispo)
        this.currentDate = new Date();
        this.calendarDate = new Date(this.currentDate);
        this.timeSource = 'local';
        this.currentLanguage = this.loadLanguage();
        this.translations = this.getTranslations();
        
        this.data = this.loadData();
        // Initialiser après récupération de l'heure réseau
        this.syncCurrentDateFromNetwork().finally(() => {
            // Recalibrer le mois affiché avec la date effective
            this.calendarDate = new Date(this.currentDate);
            console.log(`[WinterArc] Source date: ${this.timeSource} -> ${this.currentDate.toString()}`);
            this.init();
        });
    }
    
    init() {
        this.updateProgress();
        this.setupEventListeners();
        this.updateLanguage(); // Charger la langue sauvegardée
        this.updateDisplay();
        this.updateStats();
        this.renderWinterArcCalendar();
    }
    
    // Gestion des données
    loadData() {
        const saved = localStorage.getItem('winterArcData');
        if (saved) {
            return JSON.parse(saved);
        }
        
        return {
            daily: {}
        };
    }
    
    saveData() {
        localStorage.setItem('winterArcData', JSON.stringify(this.data));
    }
    
    // Gestion des langues
    loadLanguage() {
        return localStorage.getItem('winterArcLanguage') || 'fr';
    }
    
    saveLanguage(language) {
        localStorage.setItem('winterArcLanguage', language);
        this.currentLanguage = language;
    }
    
    getTranslations() {
        return {
            fr: {
                title: '❄️ Winter Arc',
                subtitle: '1er octobre → 1er janvier',
                motivation: 'Construisez votre discipline jour après jour !',
                currentStreak: 'Série actuelle',
                days: 'jours',
                progressLabel: 'Progression Winter Arc',
                validationTitle: 'Winter Arc - Aujourd\'hui',
                validateDay: 'Valider le jour',
                modalTitle: 'Objectifs du jour',
                cancel: 'Annuler',
                objectives: {
                    steps: '10K pas par jour',
                    water: '2L d\'eau par jour',
                    sleep: '8h de sommeil minimum',
                    wakeup: 'Réveil entre 7h-8h',
                    no_screen: 'Pas d\'écran 1h avant le coucher',
                    no_cheat: '0 cheat meal/alcool',
                    clean: 'Environnement rangé',
                    sport: 'Sport (optionnel - max 5x/semaine)',
                    work_focus: 'Focus professionnel'
                },
                months: [
                    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
                    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
                ]
            },
            en: {
                title: '❄️ Winter Arc',
                subtitle: 'October 1st → January 1st',
                motivation: 'Build your discipline day by day!',
                currentStreak: 'Current streak',
                days: 'days',
                progressLabel: 'Winter Arc Progress',
                validationTitle: 'Winter Arc - Today',
                validateDay: 'Validate day',
                modalTitle: 'Daily objectives',
                cancel: 'Cancel',
                objectives: {
                    steps: '10K steps per day',
                    water: '2L of water per day',
                    sleep: '8h of sleep minimum',
                    wakeup: 'Wake up between 7-8am',
                    no_screen: 'No screen 1h before bedtime',
                    no_cheat: '0 cheat meal/alcohol',
                    clean: 'Clean environment',
                    sport: 'Sport (optional - max 5x/week)',
                    work_focus: 'Professional focus'
                },
                months: [
                    'January', 'February', 'March', 'April', 'May', 'June',
                    'July', 'August', 'September', 'October', 'November', 'December'
                ]
            }
        };
    }
    
    translate(key) {
        const keys = key.split('.');
        let translation = this.translations[this.currentLanguage];
        
        for (const k of keys) {
            translation = translation?.[k];
        }
        
        return translation || key;
    }
    
    updateLanguage() {
        // Mettre à jour tous les éléments avec data-translate
        document.querySelectorAll('[data-translate]').forEach(element => {
            const key = element.getAttribute('data-translate');
            const translation = this.translate(key);
            
            if (element.tagName === 'INPUT' && element.type === 'checkbox') {
                // Pour les checkboxes, mettre à jour le label associé
                const label = document.querySelector(`label[for="${element.id}"] .objective-text`);
                if (label) {
                    const objectiveKey = element.id.replace('objective', '');
                    const objectiveIndex = parseInt(objectiveKey) - 1;
                    const objectiveKeys = ['steps', 'water', 'sleep', 'wakeup', 'no_screen', 'no_cheat', 'clean', 'sport', 'work_focus'];
                    if (objectiveKeys[objectiveIndex]) {
                        label.textContent = this.translate(`objectives.${objectiveKeys[objectiveIndex]}`);
                    }
                }
            } else {
                element.textContent = translation;
            }
        });
        
        // Mettre à jour le bouton de langue
        const languageToggle = document.getElementById('languageToggle');
        languageToggle.textContent = this.currentLanguage === 'fr' ? '🇬🇧' : '🇫🇷';
        languageToggle.title = this.currentLanguage === 'fr' ? 'Switch to English' : 'Passer en français';
        
        // Mettre à jour les mois du calendrier
        this.updateCalendar();
    }
    
    toggleLanguage() {
        const newLanguage = this.currentLanguage === 'fr' ? 'en' : 'fr';
        this.saveLanguage(newLanguage);
        this.updateLanguage();
    }
    
    // Récupère la date courante via l'en-tête HTTP Date (méthode la plus simple et fiable)
    async syncCurrentDateFromNetwork() {
        try {
            // Utiliser l'en-tête Date d'une requête HTTP simple (GitHub, Google, etc.)
            const response = await fetch('https://www.google.com', { 
                method: 'HEAD',
                cache: 'no-store' 
            });
            
            const dateHeader = response.headers.get('date');
            if (dateHeader) {
                this.currentDate = new Date(dateHeader);
                this.timeSource = 'internet (HTTP Date header)';
                console.log('[WinterArc] ✓ Date synchronisée depuis internet:', this.currentDate.toString());
                return;
            }
            throw new Error('No Date header');
        } catch (err) {
            // Fallback : utiliser la date système locale
            console.warn('[WinterArc] ⚠ Impossible de récupérer l\'heure internet, utilisation de la date locale.', err.message);
            this.timeSource = 'local (système)';
        }
    }
    
    getDateKey(date = this.currentDate) {
        // Format local YYYY-MM-DD pour éviter les décalages UTC
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    
    getWeekKey(date = this.currentDate) {
        const startOfWeek = new Date(date);
        startOfWeek.setDate(date.getDate() - date.getDay());
        return startOfWeek.toISOString().split('T')[0];
    }
    
    getMonthKey(date = this.currentDate) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }
    
    // Normaliser une date à minuit (heure locale) pour des comparaisons fiables
    normalizeLocal(date) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }
    
    // Événements
    setupEventListeners() {
        // Bouton de langue
        document.getElementById('languageToggle').addEventListener('click', () => {
            this.toggleLanguage();
        });
        
        // Bouton de validation quotidien
        document.getElementById('validateToday').addEventListener('click', () => {
            this.openValidationModal();
        });
        
        // Navigation calendrier
        document.getElementById('prevMonth').addEventListener('click', () => {
            this.navigateMonth(-1);
        });
        
        document.getElementById('nextMonth').addEventListener('click', () => {
            this.navigateMonth(1);
        });
        
        // Modal de validation
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeValidationModal();
        });
        
        document.getElementById('cancelValidation').addEventListener('click', () => {
            this.closeValidationModal();
        });
        
        document.getElementById('confirmValidation').addEventListener('click', () => {
            this.confirmValidation();
        });
        
        // Cases à cocher
        const checkboxes = document.querySelectorAll('.objective-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                this.updateModalValidationButton();
            });
        });
        
        // Fermer modal en cliquant sur l'overlay
        document.getElementById('validationModal').addEventListener('click', (e) => {
            if (e.target.id === 'validationModal') {
                this.closeValidationModal();
            }
        });
    }
    
    // Ouvrir le modal de validation
    openValidationModal() {
        const today = this.getDateKey();
        const todayData = this.data.daily[today] || {};
        
        // Vérifier si le jour est déjà validé
        if (todayData.validated) {
            return; // Ne rien faire si déjà validé
        }
        
        // Réinitialiser les cases à cocher
        const checkboxes = document.querySelectorAll('.objective-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = false;
        });
        
        // Ouvrir le modal
        document.getElementById('validationModal').classList.add('show');
        this.updateModalValidationButton();
    }
    
    // Fermer le modal de validation
    closeValidationModal() {
        document.getElementById('validationModal').classList.remove('show');
    }
    
    // Mettre à jour le bouton de validation dans le modal
    updateModalValidationButton() {
        const checkboxes = document.querySelectorAll('.objective-checkbox');
        const sportCheckbox = document.getElementById('objective8'); // Sport (optionnel)
        const confirmBtn = document.getElementById('confirmValidation');
        
        // Compter les cases cochées (sauf sport)
        let checkedCount = 0;
        let totalRequired = 0;
        
        checkboxes.forEach((checkbox, index) => {
            if (index !== 7) { // Exclure le sport (index 7)
                totalRequired++;
                if (checkbox.checked) {
                    checkedCount++;
                }
            }
        });
        
        // Activer le bouton si tous les objectifs requis sont cochés
        const allRequiredChecked = checkedCount === totalRequired;
        confirmBtn.disabled = !allRequiredChecked;
        
        // Mettre à jour le texte du bouton
        if (allRequiredChecked) {
            confirmBtn.textContent = 'Valider le jour';
        } else {
            confirmBtn.textContent = `${checkedCount}/${totalRequired} objectifs`;
        }
    }
    
    // Confirmer la validation
    confirmValidation() {
        const today = this.getDateKey();
        const todayData = this.data.daily[today] || {};
        
        // Récupérer les objectifs cochés
        const objectives = {};
        const checkboxes = document.querySelectorAll('.objective-checkbox');
        checkboxes.forEach((checkbox, index) => {
            const objectiveNames = [
                'steps', 'water', 'sleep', 'wakeup', 'no_screen', 
                'no_cheat', 'clean', 'sport', 'work_focus'
            ];
            objectives[objectiveNames[index]] = checkbox.checked;
        });
        
        // Marquer le jour comme validé avec les détails
        this.data.daily[today] = { 
            ...todayData, 
            validated: true,
            objectives: objectives,
            validatedAt: new Date().toISOString()
        };
        
        this.saveData();
        this.updateDisplay();
        this.updateStats();
        this.updateCalendar();
        this.closeValidationModal();
    }
    
    // Validation quotidienne (ancienne méthode - gardée pour compatibilité)
    validateToday() {
        const today = this.getDateKey();
        const todayData = this.data.daily[today] || {};
        
        // Vérifier si le jour est déjà validé
        if (todayData.validated) {
            return; // Ne rien faire si déjà validé
        }
        
        // Marquer le jour comme validé
        this.data.daily[today] = { ...todayData, validated: true };
        
        this.saveData();
        this.updateDisplay();
        this.updateStats();
        this.updateCalendar();
    }
    
    // Affichage
    updateDisplay() {
        this.updateValidationButton();
    }
    
    updateValidationButton() {
        const today = this.getDateKey();
        const todayData = this.data.daily[today] || {};
        const validateBtn = document.getElementById('validateToday');
        
        if (todayData.validated) {
            validateBtn.classList.add('validated');
            validateBtn.querySelector('.btn-text').textContent = 'Jour validé !';
            validateBtn.querySelector('.btn-emoji').textContent = '✓';
            validateBtn.disabled = true;
        } else {
            validateBtn.classList.remove('validated');
            validateBtn.querySelector('.btn-text').textContent = 'Valider le jour';
            validateBtn.querySelector('.btn-emoji').textContent = '✓';
            validateBtn.disabled = false;
        }
    }
    
    updateProgress() {
        // Plus de progression dans l'en-tête
    }
    
    
    // Statistiques
    updateStats() {
        // Calculer la progression temporelle du Winter Arc (jours écoulés / total)
        const totalDays = Math.ceil((this.endDate - this.startDate) / (1000 * 60 * 60 * 24));
        const elapsedDays = Math.ceil((this.currentDate - this.startDate) / (1000 * 60 * 60 * 24));
        
        // Progression temporelle : combien de jours se sont écoulés depuis le début
        const winterArcProgress = Math.min((elapsedDays / totalDays) * 100, 100);
        document.getElementById('calendarProgress').textContent = `${Math.round(winterArcProgress)}%`;
        
        // Mettre à jour la barre de progression
        const progressBarFill = document.getElementById('progressBarFill');
        if (progressBarFill) {
            progressBarFill.style.width = `${winterArcProgress}%`;
        }
        
        // Calculer la série actuelle
        const currentStreak = this.calculateCurrentStreak();
        document.getElementById('currentStreak').textContent = currentStreak;
        
        // Description de la série
        let description = '';
        if (currentStreak === 0) {
            description = 'jours';
        } else if (currentStreak === 1) {
            description = 'jour';
        } else {
            description = 'jours';
        }
        document.getElementById('streakDescription').textContent = description;
    }
    
    // Navigation entre les mois
    navigateMonth(direction) {
        const winterArcStart = new Date('2025-10-01');
        const winterArcEnd = new Date('2026-01-01');
        winterArcEnd.setHours(23, 59, 59, 999);
        
        const newDate = new Date(this.calendarDate);
        newDate.setMonth(newDate.getMonth() + direction);
        
        // Vérifier les limites du Winter Arc
        if (newDate >= winterArcStart && newDate < winterArcEnd) {
            this.calendarDate = new Date(newDate);
            this.updateCalendar();
        }
    }
    
    // Mettre à jour le calendrier
    updateCalendar() {
        this.updateNavigationButtons();
        this.renderCurrentMonth();
    }
    
    // Mettre à jour les boutons de navigation
    updateNavigationButtons() {
        const winterArcStart = new Date('2025-10-01');
        const winterArcEnd = new Date('2026-01-01');
        winterArcEnd.setHours(23, 59, 59, 999);
        
        const prevBtn = document.getElementById('prevMonth');
        const nextBtn = document.getElementById('nextMonth');
        
        // Bouton précédent
        const prevDate = new Date(this.calendarDate);
        prevDate.setMonth(prevDate.getMonth() - 1);
        prevBtn.disabled = prevDate < winterArcStart;
        
        // Bouton suivant
        const nextDate = new Date(this.calendarDate);
        nextDate.setMonth(nextDate.getMonth() + 1);
        nextBtn.disabled = nextDate >= winterArcEnd;
        
        // Mettre à jour le titre du mois
        const monthNames = this.translate('months');
        const monthName = monthNames[this.calendarDate.getMonth()];
        const year = this.calendarDate.getFullYear();
        document.getElementById('currentMonth').textContent = `${monthName} ${year}`;
    }
    
    // Rendre le mois actuel
    renderCurrentMonth() {
        const calendarMonths = document.getElementById('calendarMonths');
        calendarMonths.innerHTML = '';
        
        const year = this.calendarDate.getFullYear();
        const month = this.calendarDate.getMonth();
        
        // Déterminer les jours du mois
        let endDay;
        if (month === 9) { // Octobre
            endDay = 31;
        } else if (month === 10) { // Novembre
            endDay = 30;
        } else if (month === 11) { // Décembre
            endDay = 31;
        } else if (month === 0) { // Janvier (seulement le 1er)
            endDay = 1;
        }
        
        const monthData = {
            id: 'currentMonth',
            year: year,
            month: month,
            startDay: 1,
            endDay: endDay
        };
        
        // Créer la structure HTML pour le mois
        const monthSection = document.createElement('div');
        monthSection.className = 'month-section';
        
        const monthNames = [
            'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
            'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
        ];
        
        monthSection.innerHTML = `
            <div class="calendar-weekdays">
                <div class="weekday">Lun</div>
                <div class="weekday">Mar</div>
                <div class="weekday">Mer</div>
                <div class="weekday">Jeu</div>
                <div class="weekday">Ven</div>
                <div class="weekday">Sam</div>
                <div class="weekday">Dim</div>
            </div>
            <div class="calendar-grid" id="currentMonthGrid">
                <!-- Les jours seront générés dynamiquement -->
            </div>
        `;
        
        calendarMonths.appendChild(monthSection);
        
        // Rendre le mois
        this.renderMonth(monthData);
    }
    
    // Calendrier Winter Arc
    renderWinterArcCalendar() {
        this.updateCalendar();
    }
    
    renderMonth(monthData) {
        const calendarGrid = document.getElementById('currentMonthGrid');
        if (!calendarGrid) {
            console.error('currentMonthGrid non trouvé!');
            return;
        }
        calendarGrid.innerHTML = '';
        
        const year = monthData.year;
        const month = monthData.month;
        
        // Premier jour du mois
        const firstDay = new Date(year, month, 1);
        
        // Trouver le lundi de la semaine du premier jour du mois
        let dayOfWeek = firstDay.getDay();
        // Convertir dimanche (0) en 7 pour faciliter le calcul
        if (dayOfWeek === 0) dayOfWeek = 7;
        
        // Calculer la date de début (le lundi précédent ou le premier jour)
        const startDate = new Date(firstDay);
        startDate.setDate(firstDay.getDate() - (dayOfWeek - 1));
        
        // Date actuelle pour comparaison (synchronisée réseau si possible)
        const todayKey = this.getDateKey(this.currentDate);
        
        // Limites du Winter Arc (normalisées)
        const winterArcStart = this.normalizeLocal(new Date('2025-10-01'));
        const winterArcEnd = this.normalizeLocal(new Date('2026-01-01'));
        winterArcEnd.setHours(23, 59, 59, 999);
        
        // Générer 42 jours (6 semaines)
        for (let i = 0; i < 42; i++) {
            const dayDate = new Date(startDate);
            dayDate.setDate(startDate.getDate() + i);
            const dayLocal = this.normalizeLocal(dayDate);

            const dayElement = document.createElement('div');
            dayElement.className = 'calendar-day';
            dayElement.textContent = dayLocal.getDate();
            
            const dayKey = this.getDateKey(dayLocal);
            
            // Jour d'un autre mois
            if (dayLocal.getMonth() !== month) {
                dayElement.classList.add('other-month');
            }
            
            // Jour hors Winter Arc
            if (dayLocal < winterArcStart || dayLocal > winterArcEnd) {
                dayElement.classList.add('out-of-range');
            }
            
            // Jour actuel - comparaison par clé (robuste fuseau horaire)
            if (dayKey === todayKey) {
                dayElement.classList.add('today');
            }
            
            // Jour validé (après today pour avoir priorité visuelle)
            if (this.data.daily[dayKey]?.validated) {
                dayElement.classList.add('completed');
                console.log(`[WinterArc] Jour ${dayKey} marqué comme validé`);
                
                // Si c'est le jour actuel ET validé, style spécial
                if (dayKey === todayKey) {
                    dayElement.style.cssText = `
                        background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
                        color: white !important;
                        font-weight: bold !important;
                        transform: scale(1.2) !important;
                        border: 3px solid #047857 !important;
                        box-shadow: 0 0 15px rgba(16, 185, 129, 0.8) !important;
                        z-index: 10 !important;
                        position: relative !important;
                    `;
                }
            } else if (dayKey === todayKey) {
                // Jour actuel non validé
                dayElement.style.cssText = `
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
                    color: white !important;
                    font-weight: bold !important;
                    transform: scale(1.2) !important;
                    border: 3px solid #4c51bf !important;
                    box-shadow: 0 0 15px rgba(102, 126, 234, 0.8) !important;
                    z-index: 10 !important;
                    position: relative !important;
                `;
            }
            
            calendarGrid.appendChild(dayElement);
        }
    }
    
    calculateCurrentStreak() {
        let streak = 0;
        
        // Vérifier depuis aujourd'hui vers le passé
        for (let i = 0; i < 365; i++) {
            const checkDate = new Date(this.currentDate);
            checkDate.setDate(checkDate.getDate() - i);
            const dateKey = this.getDateKey(checkDate);
            const dayData = this.data.daily[dateKey] || {};
            
            if (dayData.validated) {
                streak++;
            } else {
                break;
            }
        }
        
        return streak;
    }
    
    isSameDay(date1, date2) {
        return date1.getDate() === date2.getDate() &&
               date1.getMonth() === date2.getMonth() &&
               date1.getFullYear() === date2.getFullYear();
    }
}

// Initialiser l'application
document.addEventListener('DOMContentLoaded', () => {
    new WinterArcApp();
});

// Service Worker pour PWA (optionnel)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
