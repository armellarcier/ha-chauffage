/*
 * chauffage-programme-card
 * Lovelace card: visual editor for the weekly heating schedules
 * 7 days, each with one row per displayed thermostat.
 *
 * Served by the Chauffage integration (custom_components/chauffage) and loaded on every page;
 * reads and writes through its websocket API.
 */

// Release version (same as package.json and CHANGELOG.md)
const VERSION = '0.10.1-beta.1';

const DAY_MIN = 1440;
// The duration of a change by hand, in minutes: the range of the integration; its arrows move it by
// 15 minutes, a step that is not a rule
const OVERRIDE_DURATION_MIN = 15, OVERRIDE_DURATION_MAX = 1440, OVERRIDE_DURATION_STEP = 15;

// ---------- i18n ----------
// UI texts in English and French. The language follows the user's Home Assistant language
// (French for any "fr*" language, English otherwise) unless the card sets `language`.
// Schedule and preset names are data (set by the user): not translated here.
const I18N = {
  en: {
    presets: { comfort: 'Comfort', eco: 'Eco', boost: 'Boost', frost: 'Frost protection' },
    thermostatsRequired: 'The "thermostats" option is required (list of climate.* entities)',
    error: 'Error: {message}',
    unauthorized: 'Your access level doesn’t allow this.',
    saved: 'Saved ✓',
    off: 'off',
    manual: 'manual',
    hint: 'Drag a handle to move a time · Click a slot to edit it · Double-click to add a cut',
    hintTouch: 'Drag a handle to move a time · Tap a slot to edit it · Double-tap to add a cut',
    open: 'Open {name}',
    openThermostat: 'Open the thermostat',
    copyPaste: 'Copy / paste…',
    copyDay: 'Copy the day',
    editRow: 'Edit the layers',
    layerAdd: '+ Add a layer',
    layerName: 'Name',
    layerCondition: 'Applies while (template, empty: always)',
    layerApplies: 'applies now',
    layerNotNow: 'not now',
    layerEnabled: 'Enabled',
    layerNameTaken: 'Another layer of this schedule has this name',
    layerEdit: 'Edit',
    layerMove: 'Drag to change the order (or the arrow keys): each layer overrides the layers above it',
    allLayers: 'All layers',
    allLayersTitle: 'On the rows: only the layers that apply now, or all of them',
    layerRemoveConfirm: 'Delete it and its blocks',
    openRow: 'Show the layers',
    closeRow: 'Hide the layers',
    paste: 'Paste',
    copyToWeekdays: 'Copy to Mon–Fri',
    copyToWeekend: 'Copy to Sat–Sun',
    copyToAll: 'Copy to every day',
    copyToOthers: 'Copy to the other thermostats',
    from: 'from',
    to: 'to',
    close: 'Close (Esc)',
    insertSlot: '+ Insert a slot',
    delete: 'Delete',
    temporarySetpoint: 'override',
    temporarySetpointTitle: 'Override: {label}',
    dragToChangeEnd: 'Drag to change the end',
    until: 'until',
    earlier: '{duration} earlier',
    later: '{duration} later',
    longer: '{duration} more',
    shorter: '{duration} less',
    today: 'today',
    tomorrow: 'tomorrow',
    remaining: '{duration} left',
    duration: '{h} h {mm}',
    durationDays: '{d} d',
    durationDaysHours: '{d} d {h} h',
    hours: '{h} h',
    endsNextSlot: 'at the next slot',
    endsAfter: '{duration} after the change',
    endsNoNextSlot: 'in a week, no slot ahead',
    thenSchedule: 'then {preset} (schedule)',
    endsChoose: 'Choose how long overrides last',
    untilNextSlot: 'Until {time} (next slot)',
    offUntil: '{off}: until {when}',
    offUntilNextSlot: '{off}: until the next slot',
    newOffNotice: 'New: a thermostat turned off by hand turns back on at the end of its override. To keep it off, turn off {setting}.',
    newOverride: 'New override…',
    resume: 'Resume the schedule',
    paused: 'Control paused',
    pausedNote: '{name}: control paused. Chauffage leaves it alone.',
    // Off and Fan only: a slot or an override without a preset (#91). Heat and Cool: the HVAC
    // mode a slot on a preset may choose. The HVAC modes: what an override set by hand turns a
    // thermostat on in
    hvacOff: 'Off',
    hvacFan: 'Fan only',
    slotHeat: 'Heat',
    slotCool: 'Cool',
    hvacHeatCool: 'Heat/Cool',
    hvacDry: 'Dry',
    hvacAuto: 'Auto',
    noPresetInMode: 'No preset has a value for this HVAC mode',
    notWhenCooling: 'Not used when cooling',
    notWhenHeating: 'Not used when heating',
    weekMenu: 'Week menu',
    weekAllHeat: 'All heat',
    weekAllCool: 'All cool',
    weekAllDone: '{name}: every slot of the week set to {mode}',
    slotHvac: 'HVAC mode',
    hvacModes: { heat: 'Heat', cool: 'Cool', heat_cool: 'Heat/Cool', auto: 'Auto', dry: 'Dry', fan_only: 'Fan only', off: 'Off' },
    keep: 'Thermostat’s own',
    keepValue: 'Thermostat’s own ({value})',
    fromPreset: '{value} (preset)',
    slotSetpoint: 'Setpoint: {value}',
    setpointEdit: 'Set',
    slotSetpointOwn: '{temperature} (its {preset} preset)',
    slotSetpointUnchanged: 'Setpoint unchanged when cooling',
    slotSetpointKept: 'Setpoint unchanged',
    presetCoolColor: 'Color when cooling',
    presetHeatColor: 'Color when heating',
    whenHeating: 'When heating',
    whenCooling: 'When cooling',
    change: 'Change',
    untilTomorrow: 'Until tomorrow {time}',
    untilDay: 'Until {day} {time}',
    unsupported: '{value} (not available)',
    slotsLeftOut: 'left out: {list}',
    moreSettings: 'More settings',
    fanMode: 'Fan',
    swingMode: 'Vanes',
    swingHorizontalMode: 'Horizontal vanes',
    settingWords: { up: 'up', down: 'down', left: 'left', right: 'right', swing: 'Swing', auto: 'Auto', split: 'Split' },
    capture: 'Copy from the thermostat',
    captured: 'Copied ✓',
    cellOwn: 'Its preset',
    temperatureHeatAria: 'Temperature when heating',
    temperatureCoolAria: 'Temperature when cooling',
    offWindow: 'Window open',
    offAutoStop: 'Auto stop',
    offWindowShort: 'window open',
    offAutoStopShort: 'auto stop',
    legendOff: 'Off',
    unscheduledNote: 'Chauffage does not schedule {name} yet: edit its week to schedule it.',
    unscheduledNoteReadOnly: 'Chauffage does not schedule {name}.',
    renamedNote: '{former} was renamed {entity} in Home Assistant: edit the card to use its new id.',
    pausedInfo: 'Control paused. Chauffage leaves it alone.',
    resumeShort: 'Resume control',
    viewThermostats: 'Thermostats',
    device: 'Device',
    integrationPage: 'Integration page',
    weeksTitle: 'Weeks',
    openInPanel: 'Open in {panel}',
    editWeek: 'Edit its week',
    scheduleThermostat: 'Schedule',
    inCards: 'Shown in',
    inNoCard: 'Shown in no card',
    moreActions: 'More actions',
    addThermostat: 'Schedule another thermostat',
    pageSchedules: 'Schedules',
    rulesHeading: 'Activation rules',
    panelActive: 'Active',
    panelActivate: 'Activate',
    panelDevices: 'Devices:',
    welcomeTitle: 'Welcome to Chauffage',
    welcomeIntro: 'Chauffage gives your thermostats a schedule for the week. Start by choosing them.',
    welcomePick: 'Which thermostats should Chauffage control?',
    welcomeNote: 'Chauffage controls them at once. Until you set their weeks, they stay at {preset}.',
    welcomeStartNone: 'Schedule',
    welcomeStartOne: 'Schedule 1 thermostat',
    welcomeStartMany: 'Schedule {count} thermostats',
    welcomeNoClimate: 'Home Assistant has no thermostat yet. Add your thermostat’s integration, then come back here.',
    welcomeAddDevice: 'Add an integration',
    nextTitle: 'Next steps',
    nextWeeks: 'Open a thermostat to set its weeks and its presets.',
    nextCard: 'Add the card to a dashboard: Add card → Heating schedules.',
    nextOverride: 'A setpoint you change by hand lasts {duration}, or less if a slot starts first. Then the thermostat goes back to its schedule.',
    nextOverrideDuration: 'A setpoint you change by hand lasts {duration}. Then the thermostat goes back to its schedule.',
    nextOverrideNextSlot: 'A setpoint you change by hand lasts until the next slot. Then the thermostat goes back to its schedule.',
    pageSettings: 'Settings',
    readMore: 'Read more',
    settingsTitle: 'Chauffage settings',
    otherOptions: 'Other Chauffage options',
    overridesTitle: 'Overrides',
    overrideEndTitle: 'End of overrides',
    overrideEndIntro: 'A setpoint changed by hand becomes an override. Choose how long it lasts.',
    overrideEndDuration: 'For {duration} (default)',
    overrideEndWithin: 'For {duration}, or less if a slot starts first',
    overrideEndNextSlot: 'Until the next slot',
    offEndTitle: 'Turned off',
    offEndHelp: 'By hand, from the card, or by an automation that turns it off without an end.',
    offEndNextSlot: 'Until the next slot (default)',
    offEndDuration: 'For {duration}',
    overrideNextSlotMeans: "A slot that starts in less than 15 min doesn't count.",
    hvacControlTitle: 'Control the HVAC mode',
    hvacControlOn: 'On (default)',
    hvacControlOff: 'Off',
    hvacControlHelp: 'Off: Chauffage never turns a thermostat on or off, and never switches it between heat and cool.',
    hvacControlHouse: 'As the house ({value})',
    hvacControlHouseOn: 'on',
    hvacControlHouseOff: 'off',
    hvacControlThermostatOn: 'On',
    hvacControlAsk: 'These slots change:',
    hvacSlotRemoved: 'removed',
    hvacControlConfirm: 'Turn off',
    overrideDurationTitle: 'Duration',
    overrideDurationInvalid: 'Choose a duration from {min} to {max}, in hours and minutes: 2:45.',
    nextClose: 'Close',
    noThermostatYet: 'No thermostat is scheduled yet.',
    scheduleThermostats: 'Schedule thermostats',
    entityRequired: 'The "entity" option is required (a climate.* thermostat)',
    entityMissing: '{entity} does not exist in Home Assistant',
    notScheduled: 'Chauffage does not schedule this thermostat.',
    scheduleIt: 'Schedule it',
    newAccessNotice: 'New: let users who are not admins plan the weeks.',
    newSettingNotice: 'New: choose how long an override lasts.',
    accessTitle: 'Access level',
    accessIntro: 'For users who are not admins.',
    accessUse: 'Use (default)',
    accessUseText: 'Overrides, pause, active schedule',
    accessPlan: 'Plan',
    accessPlanText: 'Also the weeks and the schedules, from the cards',
    accessSetUp: 'Set up',
    accessSetUpText: 'Also the Chauffage panel: presets, rules, thermostats',
    accessSetUpWarning: 'Their changes reach every room.',
    accessSidebarNote: 'Each user can hide Chauffage from their sidebar, in their profile.',
    thermostatCardName: 'Scheduled thermostat',
    thermostatCardDescription: 'One thermostat scheduled by Chauffage: what it does now, why and until when, an override',
    hvacModeLabel: 'Mode',
    roomsCardName: 'Rooms',
    roomsCardDescription: 'One row per scheduled thermostat: what it does now, what comes next, − and +',
    summaryCardName: 'Heating summary',
    summaryCardDescription: 'A floor or the house in one row: its temperature, what heats, the overrides, the schedules',
    summaryDefaultName: 'Heating',
    heatingNone: 'Nothing heating',
    heatingOne: '1 heating',
    heatingMany: '{n} heating',
    coolingOne: '1 cooling',
    coolingMany: '{n} cooling',
    overridesOne: '1 override',
    overridesMany: '{n} overrides',
    pausedOne: '1 paused',
    pausedMany: '{n} paused',
    thenAt: '{current} → {next} {time}',
    thermostatsHint: 'Chauffage controls the scheduled thermostats. A thermostat whose control is paused stays scheduled: it keeps its weeks, but Chauffage leaves it alone.',
    pauseShort: 'Pause control',
    forget: 'Forget…',
    forgetText: '{name} will no longer be scheduled. Its weeks and settings will be deleted.',
    forgetConfirm: 'Forget it',
    activeSchedule: 'Active schedule',
    activeScheduleBar: 'Active schedule: <strong>{schedule}</strong>',
    noActiveSchedule: 'No active schedule',
    activate: 'Activate “{schedule}”',
    scheduleActivated: '“{schedule}” activated',
    newSchedule: 'New schedule',
    tabsLeft: 'Previous schedules',
    tabsRight: 'Next schedules',
    scheduleMenu: 'Rename, move or delete this schedule',
    scheduleName: 'Name',
    emptySchedule: 'Empty (Eco all week)',
    copyOfName: 'Copy of “{name}”',
    renameMenu: 'Rename…',
    changeIcon: 'Change the icon…',
    deleteMenu: 'Delete…',
    create: 'Create',
    rename: 'Rename',
    scheduleId: 'Id: {id}',
    moveLeft: '◀ Move left',
    moveRight: 'Move right ▶',
    moveUp: 'Move up',
    moveDown: 'Move down',
    deleteSchedule: 'Delete',
    confirmDelete: 'Delete “{name}” and its weeks?',
    cannotDeleteActive: 'The active schedule cannot be deleted.',
    cannotDeleteLast: 'The last schedule cannot be deleted.',
    cannotDeleteInRules: 'An activation rule uses this schedule, so you can’t delete it.',
    nameRequired: 'Give the schedule a name.',
    nameTaken: 'This name is already used.',
    multiple: 'Multiple',
    multipleTitle: 'Turn on to show several thermostats (shortcut: Ctrl+click a thermostat)',
    all: 'All',
    allTitle: 'Show every thermostat',
    history: 'History',
    groupDays: 'Group days',
    groupDaysTitle: 'Show identical days on one row: editing the row edits each of its days',
    everyDay: 'Every day',
    historyTitle: 'Show the measured temperature of the last 7 days (dashed: the setpoint applied)',
    historyUnavailable: 'History unavailable: {message}',
    measured: 'measured {range}°',
    setpoint: 'setpoint {range}°',
    showLarger: 'Show the day larger',
    showSmaller: 'Show the day smaller',
    readout: '{time} · {measured} · setpoint {setpoint}',
    copyWeekTo: 'Copy {name}’s week to…',
    copyTo: 'Copy to…',
    cancel: 'Cancel',
    save: 'Save',
    unsavedWeeks: 'Not saved: {schedules}',
    leaveUnsaved: 'The weeks of {schedules} are not saved yet.',
    leaveStay: 'Stay',
    leaveDiscard: 'Leave without saving',
    leaveSave: 'Save and leave',
    unsaved: 'Unsaved changes',
    destinations: { weekdays: 'Mon–Fri', weekend: 'Sat–Sun', all: 'every day', others: 'the other thermostats' },
    dayCopiedTo: '{name} · {day} copied to {destination}',
    weekCopiedTo: '{source}’s week copied to {target} · {schedule}',
    weekCopiedFrom: 'The {schedule} week copied here',
    copied: 'Copied: {label}',
    pastedOn: 'Pasted on {name} · {day}',
    schedule: 'Schedule',
    followsSchedule: 'Follows the schedule:',
    untilThen: '{current} until {time}, then {next}',
    untilDayThen: '{current} until {time} ({day}), then {next}',
    allWeek: '{current} all week',
    todayTitle: 'Today',
    week: 'Week',
    stale: 'These schedules were changed elsewhere in the meantime: cancel to reload them, then redo your changes.',
    presetHint: '(its preset)',
    setPresets: 'Set the presets',
    presetFor: '{preset} · {name}',
    ownPreset: 'Device preset',
    presetTemperature: 'Temperature',
    presetAuto: 'Default ({value})',
    apply: 'OK',
    viewPresets: 'Presets',
    defaultHelp: 'The default temperature: for the thermostats that have no preset of their own for this one.',
    presetsIntro: 'A preset is an intent (Comfort, Eco…). Each thermostat turns it into its own settings. Choose a preset or a cell to change it.',
    presetsUnknown: '? : the temperature of a thermostat’s own preset is known once it has been used.',
    defaultTemperature: '{value}° by default',
    presetDefaultTemperature: 'Default temperature',
    cellOwnPreset: 'its {preset} preset',
    cellSetHere: 'set here',
    cellHeatSetHere: 'heat set here',
    cellCoolSetHere: 'cool set here',
    presetUsedHeating: 'Used when heating in a schedule: keep a temperature.',
    presetUsedCooling: 'Used when cooling in a schedule: keep a temperature.',
    thenNext: 'then {next}',
    cellDefault: 'default',
    addPresetButton: '+ Add a preset',
    ownPresetsOnDevice: 'Set its own presets on its device',
    confirmDeletePreset: 'Delete “{name}”?',
    newPreset: 'New preset',
    presetName: 'Name',
    presetColor: 'Color',
    deletePreset: 'Delete this preset',
    replaceWith: 'replaced by',
    rulesIntro: 'Schedules activated by themselves: the first rule that applies wins (its template is true, or gives the name or id of a schedule). A schedule chosen by hand stays until the rules give another one.',
    rulesEmpty: 'No rules: the active schedule is chosen by hand (card, select entity, automations).',
    rulesTry: 'Try a template',
    ruleActivates: 'activates',
    ruleTrue: 'true',
    ruleFalse: 'false',
    ruleError: 'template error',
    ruleUnsaved: 'not saved',
    ruleNoSchedule: 'no schedule',
    ruleTemplateGives: 'the schedule the template gives',
    ruleText: 'gives “{text}”',
    ruleNotBoolean: 'neither true nor false: counts as false',
    ruleNamesNone: 'no schedule with this name or id',
    ruleChooseSchedule: 'true or false: choose the schedule it activates',
    ruleAdd: '+ Add a rule',
    ruleUp: 'Move up',
    ruleDown: 'Move down',
    rulesOtherwise: 'Otherwise',
    rulesKeep: 'keep the active schedule',
    rulesOutcome: 'The rules give {schedule}.',
    rulesNoOutcome: 'No rule is true: the active schedule stays.',
    rulesByHand: '{schedule} was chosen by hand: it stays until the rules change.',
    integrationMissing: 'The Chauffage integration is not set up: add it in Settings → Devices & services.',
    restartNeeded: 'Chauffage was updated: restart Home Assistant to finish the update.',
    reloadNeeded: 'Chauffage was updated: reload the page to finish the update.',
    reloadPage: 'Reload',
    // The card in HA's "Add card" dialog
    cardName: 'Heating schedules',
    cardDescription: 'Weekly heating schedules, several thermostats per day',
    // Visual editor of the card
    editorThermostats: 'Thermostats (required)',
    editorRemovedScheduled: '{name} is still scheduled, so Chauffage keeps controlling it. To stop, pause its control or forget it in the Chauffage panel, on the Thermostats tab.',
    editorRenamed: 'Renamed {entity} in Home Assistant.',
    editorUseNewId: 'Use the new id',
    editorThermostat: 'Thermostat',
    editorEdit: 'Edit',
    editorRemove: 'Remove',
    editorBack: 'Back',
    editorShownAs: 'Shown as “{name}”',
    editorName: 'Name (optional)',
    editorNameDefault: 'Leave empty to use “{name}”',
    editorShowAll: 'Show every thermostat at first',
    editorStep: 'Time step (minutes)',
    editorThermostatsOptional: 'Thermostats (optional)',
    editorAllScheduled: 'Every thermostat Chauffage schedules is shown. Add one to choose the list.',
    editorIcon: 'Icon (optional)',
    editorTapAction: 'Tap action (optional)',
    editorShowSchedules: 'Schedule menu',
  },
  fr: {
    presets: { comfort: 'Confort', eco: 'Éco', boost: 'Boost', frost: 'Hors-gel' },
    thermostatsRequired: 'Le paramètre "thermostats" est requis (liste d\'entités climate.*)',
    error: 'Erreur : {message}',
    unauthorized: 'Votre niveau d’accès ne le permet pas.',
    saved: 'Enregistré ✓',
    off: 'éteint',
    manual: 'manuel',
    hint: 'Glisser une poignée pour déplacer un horaire · Clic sur un créneau pour le modifier · Double-clic pour ajouter une coupure',
    hintTouch: 'Glisser une poignée pour déplacer un horaire · Toucher un créneau pour le modifier · Toucher deux fois pour ajouter une coupure',
    open: 'Ouvrir {name}',
    openThermostat: 'Ouvrir le thermostat',
    copyPaste: 'Copier / coller…',
    copyDay: 'Copier la journée',
    editRow: 'Modifier les calques',
    layerAdd: '+ Ajouter un calque',
    layerName: 'Nom',
    layerCondition: 'S’applique tant que (template, vide : toujours)',
    layerApplies: 's’applique',
    layerNotNow: 'pas maintenant',
    layerEnabled: 'Activé',
    layerNameTaken: 'Un autre calque de ce planning porte ce nom',
    layerEdit: 'Modifier',
    layerMove: 'Glisser pour changer l’ordre (ou les flèches) : chaque calque remplace ceux du dessus',
    allLayers: 'Tous les calques',
    allLayersTitle: 'Sur les lignes : seulement les calques qui s’appliquent, ou tous',
    layerRemoveConfirm: 'Le supprimer avec ses blocs',
    openRow: 'Afficher les calques',
    closeRow: 'Masquer les calques',
    paste: 'Coller',
    copyToWeekdays: 'Copier vers Lun–Ven',
    copyToWeekend: 'Copier vers Sam–Dim',
    copyToAll: 'Copier vers tous les jours',
    copyToOthers: 'Copier vers les autres thermostats',
    from: 'de',
    to: 'à',
    close: 'Fermer (Échap)',
    insertSlot: '+ Insérer un créneau',
    delete: 'Supprimer',
    temporarySetpoint: 'dérogation',
    temporarySetpointTitle: 'Dérogation : {label}',
    dragToChangeEnd: 'Glisser pour changer la fin',
    until: 'jusqu\'à',
    earlier: '{duration} plus tôt',
    later: '{duration} plus tard',
    longer: '{duration} de plus',
    shorter: '{duration} de moins',
    today: 'aujourd\'hui',
    tomorrow: 'demain',
    remaining: 'encore {duration}',
    duration: '{h} h {mm}',
    durationDays: '{d} j',
    durationDaysHours: '{d} j {h} h',
    hours: '{h} h',
    endsNextSlot: 'au prochain créneau',
    endsAfter: '{duration} après le changement',
    endsNoNextSlot: 'dans une semaine, aucun créneau prévu',
    thenSchedule: 'puis {preset} (planning)',
    endsChoose: 'Choisir la durée des dérogations',
    untilNextSlot: "Jusqu'à {time} (prochain créneau)",
    offUntil: "{off} : jusqu'à {when}",
    offUntilNextSlot: "{off} : jusqu'au prochain créneau",
    newOffNotice: 'Nouveau : un thermostat éteint à la main se rallume à la fin de sa dérogation. Pour le laisser éteint, désactivez {setting}.',
    newOverride: 'Nouvelle dérogation…',
    resume: 'Reprendre le planning',
    paused: 'Pilotage suspendu',
    pausedNote: '{name} : pilotage suspendu. Chauffage n\'y touche plus.',
    hvacOff: 'Éteint',
    hvacModes: { heat: 'Chauffage', cool: 'Climatisation', heat_cool: 'Chauffage/Climatisation', auto: 'Automatique', dry: 'Déshumidification', fan_only: 'Ventilation uniquement', off: 'Éteint' },
    hvacFan: 'Ventilation',
    slotHeat: 'Chauffe',
    slotCool: 'Clim',
    hvacHeatCool: 'Chauffe/Clim',
    hvacDry: 'Déshum.',
    hvacAuto: 'Auto',
    noPresetInMode: 'Aucun préréglage n’a de valeur pour ce mode HVAC',
    notWhenCooling: 'Pas utilisé en clim',
    notWhenHeating: 'Pas utilisé en chauffe',
    weekMenu: 'Menu de la semaine',
    weekAllHeat: 'Tout en chauffe',
    weekAllCool: 'Tout en clim',
    weekAllDone: '{name} : tous les créneaux de la semaine en {mode}',
    slotHvac: 'Mode HVAC',
    presetCoolColor: 'Couleur en clim',
    presetHeatColor: 'Couleur en chauffe',
    keep: 'Celui du thermostat',
    keepValue: 'Celui du thermostat ({value})',
    fromPreset: '{value} (préréglage)',
    slotSetpoint: 'Consigne : {value}',
    setpointEdit: 'Régler',
    slotSetpointOwn: '{temperature} (son préréglage {preset})',
    slotSetpointUnchanged: 'Consigne inchangée en clim',
    slotSetpointKept: 'Consigne inchangée',
    whenHeating: 'En chauffe',
    whenCooling: 'En clim',
    change: 'Modifier',
    untilTomorrow: 'Jusqu\'à demain {time}',
    untilDay: 'Jusqu\'à {day} {time}',
    unsupported: '{value} (indisponible)',
    slotsLeftOut: 'non repris : {list}',
    moreSettings: 'Plus de réglages',
    fanMode: 'Ventilateur',
    swingMode: 'Volets',
    swingHorizontalMode: 'Volets horizontaux',
    settingWords: { up: 'haut', down: 'bas', left: 'gauche', right: 'droite', swing: 'Oscillation', auto: 'Auto', split: 'Écarté' },
    capture: 'Copier depuis le thermostat',
    captured: 'Copié ✓',
    cellOwn: 'Son préréglage',
    temperatureHeatAria: 'Température en chauffe',
    temperatureCoolAria: 'Température en clim',
    offWindow: 'Fenêtre ouverte',
    offAutoStop: 'Arrêt auto',
    offWindowShort: 'fenêtre ouverte',
    offAutoStopShort: 'arrêt auto',
    legendOff: 'Éteint',
    unscheduledNote: 'Chauffage ne programme pas encore {name} : modifiez sa semaine pour le programmer.',
    unscheduledNoteReadOnly: 'Chauffage ne programme pas {name}.',
    renamedNote: '{former} a été renommé {entity} dans Home Assistant : modifiez la carte pour utiliser son nouvel identifiant.',
    pausedInfo: 'Pilotage suspendu. Chauffage n\'y touche plus.',
    resumeShort: 'Reprendre le pilotage',
    viewThermostats: 'Thermostats',
    device: 'Appareil',
    integrationPage: 'Page de l’intégration',
    weeksTitle: 'Semaines',
    openInPanel: 'Ouvrir dans {panel}',
    editWeek: 'Modifier sa semaine',
    scheduleThermostat: 'Programmer',
    inCards: 'Affiché dans',
    inNoCard: 'Affiché dans aucune carte',
    moreActions: "Plus d'actions",
    addThermostat: 'Programmer un autre thermostat',
    pageSchedules: 'Plannings',
    rulesHeading: "Règles d'activation",
    panelActive: 'Actif',
    panelActivate: 'Activer',
    panelDevices: 'Appareils :',
    welcomeTitle: 'Bienvenue dans Chauffage',
    welcomeIntro: 'Chauffage donne à vos thermostats un planning pour la semaine. Commencez par les choisir.',
    welcomePick: 'Quels thermostats Chauffage doit-il piloter ?',
    welcomeNote: "Chauffage les pilote tout de suite. Tant que vous n'avez pas réglé leurs semaines, ils restent en {preset}.",
    welcomeStartNone: 'Programmer',
    welcomeStartOne: 'Programmer 1 thermostat',
    welcomeStartMany: 'Programmer {count} thermostats',
    welcomeNoClimate: "Home Assistant n'a encore aucun thermostat. Ajoutez l'intégration de votre thermostat, puis revenez ici.",
    welcomeAddDevice: 'Ajouter une intégration',
    nextTitle: 'Et maintenant',
    nextWeeks: 'Ouvrez un thermostat pour régler ses semaines et ses préréglages.',
    nextCard: 'Ajoutez la carte à un tableau de bord : Ajouter une carte → Plannings de chauffe.',
    nextOverride: 'Une consigne changée à la main dure {duration}, ou moins si un créneau commence avant. Ensuite, le thermostat reprend son planning.',
    nextOverrideDuration: 'Une consigne changée à la main dure {duration}. Ensuite, le thermostat reprend son planning.',
    nextOverrideNextSlot: "Une consigne changée à la main dure jusqu'au prochain créneau. Ensuite, le thermostat reprend son planning.",
    pageSettings: 'Réglages',
    readMore: 'En savoir plus',
    settingsTitle: 'Réglages de Chauffage',
    otherOptions: 'Autres options de Chauffage',
    overridesTitle: 'Dérogations',
    overrideEndTitle: 'Fin des dérogations',
    overrideEndIntro: 'Une consigne changée à la main devient une dérogation. Choisissez combien de temps elle dure.',
    overrideEndDuration: 'Pendant {duration} (par défaut)',
    overrideEndWithin: 'Pendant {duration}, ou moins si un créneau commence avant',
    overrideEndNextSlot: "Jusqu'au prochain créneau",
    offEndTitle: 'Thermostat éteint',
    offEndHelp: "À la main, depuis la carte, ou par une automatisation qui l'éteint sans donner de fin.",
    offEndNextSlot: "Jusqu'au prochain créneau (par défaut)",
    offEndDuration: 'Pendant {duration}',
    overrideNextSlotMeans: 'Un créneau qui commence dans moins de 15 min ne compte pas.',
    hvacControlTitle: 'Contrôler le mode HVAC',
    hvacControlOn: 'Activé (par défaut)',
    hvacControlOff: 'Désactivé',
    hvacControlHelp: "Désactivé : Chauffage n'allume ni n'éteint jamais un thermostat, et ne le fait jamais passer du chauffage à la clim.",
    hvacControlHouse: 'Comme la maison ({value})',
    hvacControlHouseOn: 'activé',
    hvacControlHouseOff: 'désactivé',
    hvacControlThermostatOn: 'Activé',
    hvacControlAsk: 'Ces créneaux changent :',
    hvacSlotRemoved: 'supprimé',
    hvacControlConfirm: 'Désactiver',
    overrideDurationTitle: 'Durée',
    overrideDurationInvalid: 'Choisissez une durée de {min} à {max}, en heures et minutes : 2:45.',
    nextClose: 'Fermer',
    noThermostatYet: "Aucun thermostat n'est encore programmé.",
    scheduleThermostats: 'Programmer des thermostats',
    entityRequired: 'Le paramètre "entity" est requis (un thermostat climate.*)',
    entityMissing: '{entity} n’existe pas dans Home Assistant',
    notScheduled: 'Chauffage ne programme pas ce thermostat.',
    scheduleIt: 'Le programmer',
    newAccessNotice: 'Nouveau : laissez les utilisateurs non administrateurs programmer les semaines.',
    newSettingNotice: 'Nouveau : choisissez combien de temps dure une dérogation.',
    accessTitle: 'Niveau d’accès',
    accessIntro: 'Pour les utilisateurs non administrateurs.',
    accessUse: 'Utiliser (par défaut)',
    accessUseText: 'Dérogations, pause, planning actif',
    accessPlan: 'Programmer',
    accessPlanText: 'Aussi les semaines et les plannings, depuis les cartes',
    accessSetUp: 'Configurer',
    accessSetUpText: 'Aussi le panneau Chauffage : préréglages, règles, thermostats',
    accessSetUpWarning: 'Leurs changements touchent toutes les pièces.',
    accessSidebarNote: 'Chacun peut masquer Chauffage de sa barre latérale, dans son profil.',
    thermostatCardName: 'Thermostat programmé',
    thermostatCardDescription: 'Un thermostat programmé par Chauffage : ce qu’il fait, pourquoi et jusqu’à quand, une dérogation',
    hvacModeLabel: 'Mode',
    roomsCardName: 'Pièces',
    roomsCardDescription: 'Une ligne par thermostat programmé : ce qu’il fait, ce qui suit, − et +',
    summaryCardName: 'Résumé du chauffage',
    summaryCardDescription: 'Un étage ou la maison en une ligne : sa température, ce qui chauffe, les dérogations, les plannings',
    summaryDefaultName: 'Chauffage',
    heatingNone: 'Rien ne chauffe',
    heatingOne: '1 chauffe',
    heatingMany: '{n} chauffent',
    coolingOne: '1 refroidit',
    coolingMany: '{n} refroidissent',
    overridesOne: '1 dérogation',
    overridesMany: '{n} dérogations',
    pausedOne: '1 en pause',
    pausedMany: '{n} en pause',
    thenAt: '{current} → {next} {time}',
    thermostatsHint: 'Chauffage pilote les thermostats programmés. Un thermostat au pilotage suspendu reste programmé : il garde ses semaines, mais Chauffage n\'y touche plus.',
    pauseShort: 'Suspendre le pilotage',
    forget: 'Oublier…',
    forgetText: '{name} ne sera plus programmé. Ses semaines et ses réglages seront supprimés.',
    forgetConfirm: "L'oublier",
    activeSchedule: 'Planning actif',
    activeScheduleBar: 'Planning actif : <strong>{schedule}</strong>',
    noActiveSchedule: 'Aucun planning actif',
    activate: 'Activer « {schedule} »',
    scheduleActivated: 'Planning « {schedule} » activé',
    newSchedule: 'Nouveau planning',
    tabsLeft: 'Plannings précédents',
    tabsRight: 'Plannings suivants',
    scheduleMenu: 'Renommer, déplacer ou supprimer ce planning',
    scheduleName: 'Nom',
    emptySchedule: 'Vide (Éco toute la semaine)',
    copyOfName: 'Copie de « {name} »',
    renameMenu: 'Renommer…',
    changeIcon: 'Changer l’icône…',
    deleteMenu: 'Supprimer…',
    create: 'Créer',
    rename: 'Renommer',
    scheduleId: 'Identifiant : {id}',
    moveLeft: '◀ Déplacer à gauche',
    moveRight: 'Déplacer à droite ▶',
    moveUp: 'Monter',
    moveDown: 'Descendre',
    deleteSchedule: 'Supprimer',
    confirmDelete: 'Supprimer « {name} » et ses semaines ?',
    cannotDeleteActive: 'Le planning actif ne peut pas être supprimé.',
    cannotDeleteLast: 'Le dernier planning ne peut pas être supprimé.',
    cannotDeleteInRules: 'Une règle d’activation utilise ce planning. Vous ne pouvez donc pas le supprimer.',
    nameRequired: 'Donnez un nom au planning.',
    nameTaken: 'Ce nom est déjà utilisé.',
    multiple: 'Plusieurs',
    multipleTitle: 'Activer pour afficher plusieurs thermostats (raccourci : Ctrl+clic sur un thermostat)',
    all: 'Tous',
    allTitle: 'Afficher tous les thermostats',
    history: 'Historique',
    groupDays: 'Grouper les jours',
    groupDaysTitle: 'Afficher les jours identiques sur une ligne : modifier la ligne modifie chacun de ses jours',
    everyDay: 'Tous les jours',
    historyTitle: 'Afficher la température mesurée des 7 derniers jours (pointillés : la consigne appliquée)',
    historyUnavailable: 'Historique indisponible : {message}',
    measured: 'mesuré {range}°',
    setpoint: 'consigne {range}°',
    showLarger: 'Voir la journée en grand',
    showSmaller: 'Réduire la journée',
    readout: '{time} · {measured} · consigne {setpoint}',
    copyWeekTo: 'Copier la semaine de {name} vers…',
    copyTo: 'Copier vers…',
    cancel: 'Annuler',
    save: 'Enregistrer',
    unsavedWeeks: 'Non enregistré : {schedules}',
    leaveUnsaved: 'Les semaines de {schedules} ne sont pas enregistrées.',
    leaveStay: 'Rester',
    leaveDiscard: 'Quitter sans enregistrer',
    leaveSave: 'Enregistrer et quitter',
    unsaved: 'Modifications non enregistrées',
    destinations: { weekdays: 'Lun–Ven', weekend: 'Sam–Dim', all: 'tous les jours', others: 'les autres thermostats' },
    dayCopiedTo: '{name} · {day} copié vers {destination}',
    weekCopiedTo: 'Semaine de {source} copiée vers {target} · {schedule}',
    weekCopiedFrom: 'Semaine {schedule} copiée ici',
    copied: 'Copié : {label}',
    pastedOn: 'Collé sur {name} · {day}',
    schedule: 'Planning',
    followsSchedule: 'Suit le planning :',
    untilThen: '{current} jusqu\'à {time}, puis {next}',
    untilDayThen: '{current} jusqu\'à {time} ({day}), puis {next}',
    allWeek: '{current} toute la semaine',
    todayTitle: 'Aujourd\'hui',
    week: 'Semaine',
    stale: 'Ces plannings ont été modifiés ailleurs entre-temps : annulez pour les recharger, puis refaites vos modifications.',
    presetHint: '(son préréglage)',
    setPresets: 'Régler les préréglages',
    presetFor: '{preset} · {name}',
    ownPreset: 'Préréglage de l\'appareil',
    presetTemperature: 'Température',
    presetAuto: 'Par défaut ({value})',
    apply: 'OK',
    viewPresets: 'Préréglages',
    defaultHelp: 'La température par défaut : pour les thermostats qui n\'ont pas de préréglage à eux pour celui-ci.',
    presetsIntro: 'Un préréglage est une intention (Confort, Éco…). Chaque thermostat la traduit en ses propres réglages. Choisissez un préréglage ou une case pour le modifier.',
    presetsUnknown: '? : la température d’un préréglage du thermostat est connue une fois qu’il a servi.',
    defaultTemperature: '{value}° par défaut',
    presetDefaultTemperature: 'Température par défaut',
    cellOwnPreset: 'son préréglage {preset}',
    cellSetHere: 'réglé ici',
    cellHeatSetHere: 'chauffe réglée ici',
    cellCoolSetHere: 'clim réglée ici',
    presetUsedHeating: 'Utilisé en chauffe dans un planning : gardez une température.',
    presetUsedCooling: 'Utilisé en clim dans un planning : gardez une température.',
    thenNext: 'puis {next}',
    cellDefault: 'par défaut',
    addPresetButton: '+ Ajouter un préréglage',
    ownPresetsOnDevice: 'Régler ses propres préréglages sur son appareil',
    confirmDeletePreset: 'Supprimer « {name} » ?',
    newPreset: 'Nouveau préréglage',
    presetName: 'Nom',
    presetColor: 'Couleur',
    deletePreset: 'Supprimer ce préréglage',
    replaceWith: 'remplacé par',
    rulesIntro: 'Les plannings s’activent tout seuls : la première règle qui s’applique l’emporte (son template est vrai, ou donne le nom ou l’identifiant d’un planning). Un planning choisi à la main reste jusqu’à ce que les règles en donnent un autre.',
    rulesEmpty: 'Aucune règle : le planning actif est choisi à la main (carte, entité select, automatisations).',
    rulesTry: 'Essayer un template',
    ruleActivates: 'active',
    ruleTrue: 'vrai',
    ruleFalse: 'faux',
    ruleError: 'erreur du template',
    ruleUnsaved: 'non enregistrée',
    ruleNoSchedule: 'aucun planning',
    ruleTemplateGives: 'le planning donné par le template',
    ruleText: 'rend « {text} »',
    ruleNotBoolean: 'ni vrai ni faux : compte comme faux',
    ruleNamesNone: 'aucun planning de ce nom ou identifiant',
    ruleChooseSchedule: 'vrai ou faux : choisissez le planning qu’il active',
    ruleAdd: '+ Ajouter une règle',
    ruleUp: 'Monter',
    ruleDown: 'Descendre',
    rulesOtherwise: 'Sinon',
    rulesKeep: 'garder le planning actif',
    rulesOutcome: 'Les règles donnent {schedule}.',
    rulesNoOutcome: 'Aucune règle n’est vraie : le planning actif reste.',
    rulesByHand: '{schedule} a été choisi à la main : il reste jusqu’à ce que les règles changent.',
    integrationMissing: 'L’intégration Chauffage n’est pas configurée : ajoutez-la dans Paramètres → Appareils et services.',
    restartNeeded: 'Chauffage a été mis à jour : redémarrez Home Assistant pour terminer la mise à jour.',
    reloadNeeded: 'Chauffage a été mis à jour : rechargez la page pour terminer la mise à jour.',
    reloadPage: 'Recharger',
    // The card in HA's "Add card" dialog
    cardName: 'Plannings de chauffe',
    cardDescription: 'Plannings de chauffe hebdomadaires, plusieurs thermostats par journée',
    // Visual editor of the card
    editorThermostats: 'Thermostats (obligatoire)',
    editorRemovedScheduled: '{name} est toujours programmé, donc Chauffage continue de le piloter. Pour l’arrêter, suspendez son pilotage ou oubliez-le dans le panneau Chauffage, sur l’onglet Thermostats.',
    editorRenamed: 'Renommé {entity} dans Home Assistant.',
    editorUseNewId: 'Utiliser le nouvel identifiant',
    editorThermostat: 'Thermostat',
    editorEdit: 'Modifier',
    editorRemove: 'Retirer',
    editorBack: 'Retour',
    editorShownAs: 'Affiché « {name} »',
    editorName: 'Nom (facultatif)',
    editorNameDefault: 'Laisser vide pour « {name} »',
    editorShowAll: 'Afficher tous les thermostats au départ',
    editorStep: 'Pas des horaires (minutes)',
    editorThermostatsOptional: 'Thermostats (facultatif)',
    editorAllScheduled: 'Tous les thermostats programmés sont affichés. Ajoutez-en un pour choisir la liste.',
    editorIcon: 'Icône (facultatif)',
    editorTapAction: 'Action au tap (facultatif)',
    editorShowSchedules: 'Menu des plannings',
  },
};

// UI language: "fr*" → French, anything else → English (the only two translations so far)
function resolveLanguage(hass, configured) {
  const lang = String(configured || (hass && ((hass.locale && hass.locale.language) || hass.language)) || 'en').toLowerCase();
  return lang.startsWith('fr') ? 'fr' : 'en';
}

// Locale used by Intl for formats: the user's own (e.g. "en-GB", "fr-CA"), unless the card forces
// a language. Falls back to the UI language when Intl does not know it.
function resolveIntlLocale(hass, configured, lang) {
  const candidate = configured || (hass && ((hass.locale && hass.locale.language) || hass.language)) || lang;
  try {
    return Intl.getCanonicalLocales(candidate)[0] || lang;
  } catch (e) {
    return lang;
  }
}

// HA profile "Number format" → locale whose decimal separator matches (as HA's frontend does)
function numberLocale(setting, intlLocale) {
  switch (setting) {
    case 'comma_decimal': return 'en-US'; // 1,234.5
    case 'decimal_comma': return 'de'; // 1.234,5
    case 'space_comma': return 'fr'; // 1 234,5
    case 'quote_decimal': return 'de-CH'; // 1'234.5
    case 'system': return undefined; // browser default
    default: return intlLocale; // "language"
  }
}

// HA profile "Time format" → Intl hourCycle (undefined = the locale's default)
function hourCycle(setting) {
  if (setting === '12') return 'h12';
  if (setting === '24') return 'h23';
  return undefined;
}

const WEEKDAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

// HA profile "First day of the week" → 0 (Monday) … 6 (Sunday)
function firstWeekday(setting, intlLocale) {
  const i = WEEKDAY_KEYS.indexOf(setting);
  if (i >= 0) return i;
  try {
    const loc = new Intl.Locale(setting === 'system' ? Intl.DateTimeFormat().resolvedOptions().locale : intlLocale);
    const info = typeof loc.getWeekInfo === 'function' ? loc.getWeekInfo() : loc.weekInfo;
    if (info && info.firstDay) return (info.firstDay + 6) % 7; // Intl: 1 = Monday … 7 = Sunday
  } catch (e) { /* older browsers */ }
  return 0;
}

const capitalize = (s) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
const REFERENCE_MONDAY = new Date(2024, 0, 1); // Monday, January 1, 2024

// Everything the UI needs to speak the user's language, following hass.locale
function makeLocale(hass, configured) {
  const prefs = (hass && hass.locale) || {};
  const lang = resolveLanguage(hass, configured);
  const strings = I18N[lang];
  const intlLocale = resolveIntlLocale(hass, configured, lang);
  const cycle = configured ? undefined : hourCycle(prefs.time_format);
  const hour12 = new Intl.DateTimeFormat(intlLocale, { hour: 'numeric', hourCycle: cycle }).resolvedOptions().hour12 === true;
  // Like HA's frontend: "06:30" on a 24 h clock, "6:30 AM" on a 12 h clock
  const timeFormat = new Intl.DateTimeFormat(intlLocale, { hour: hour12 ? 'numeric' : '2-digit', minute: '2-digit', hourCycle: cycle });
  const hourFormat = new Intl.DateTimeFormat(intlLocale, { hour: 'numeric', hourCycle: cycle });
  const numberFormat = prefs.number_format === 'none' ? null
    : new Intl.NumberFormat(numberLocale(configured ? 'language' : prefs.number_format, intlLocale), { maximumFractionDigits: 2 });
  // Day names in the UI language (so that they match the rest of the card)
  const dayName = (style) => [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = new Date(REFERENCE_MONDAY);
    d.setDate(d.getDate() + i);
    return capitalize(new Intl.DateTimeFormat(lang, { weekday: style }).format(d).replace(/\.$/, ''));
  });
  const first = firstWeekday(configured ? 'language' : prefs.first_weekday, intlLocale);
  const unit = (hass && hass.config && hass.config.unit_system && hass.config.unit_system.temperature) || '°C';
  const t = (key, vars = {}) => String(strings[key] ?? I18N.en[key] ?? key)
    .replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  const long = dayName('long');
  const short = dayName('short');
  // Display order of the days (indexes in the Monday-based schedule data)
  const order = [0, 1, 2, 3, 4, 5, 6].map((i) => (first + i) % 7);
  const at = (minutes) => {
    const d = new Date(REFERENCE_MONDAY);
    d.setMinutes(minutes % DAY_MIN);
    return d;
  };
  return {
    lang, intlLocale, hour12, unit, t,
    // The words for AM and PM in the user's language, typed in the time fields ("p. m." in Spanish).
    // Read when a time field is left, not on every update of hass.
    get periods() {
      const format = new Intl.DateTimeFormat(intlLocale, { hour: 'numeric', hourCycle: 'h12' });
      return [60, 13 * 60].map((m) => (format.formatToParts(at(m)).find((p) => p.type === 'dayPeriod') || {}).value || '');
    },
    // Changes when any language / format preference changes (triggers a redraw)
    signature: JSON.stringify([lang, intlLocale, unit, configured || null, prefs]),
    days: long,
    daysShort: short,
    dayOrder: order,
    // A date in the UI language, without its year: "19 octobre", "October 19"
    date: (d) => new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long' }).format(d),
    // The day of a date in a few letters, in a label: "sam.", "Sat"; a week away or more, its
    // date in figures: "19/10"
    dayShort: (d) => new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(d),
    dateShort: (d) => new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'numeric' }).format(d),
    // Days of a row → "Mon–Fri", "Sat, Sun", "Mon, Wed–Fri", "Mon–Sun" (one day: its name; the
    // whole week in the long style: "Every day")
    daysLabel: (days, style = 'short') => {
      if (days.length === 7 && style === 'long') return t('everyDay');
      if (days.length === 1) return (style === 'short' ? short : long)[days[0]];
      const pos = days.map((d) => order.indexOf(d)).sort((a, b) => a - b);
      const runs = [];
      pos.forEach((p) => { const r = runs[runs.length - 1]; if (r && r[1] === p - 1) r[1] = p; else runs.push([p, p]); });
      // A week starting on the weekend keeps it together: "Sat, Sun" in a Sunday-first week
      if (runs.length > 1 && order[0] >= 5 && runs[0][0] === 0 && runs[0][1] === 0 && runs[runs.length - 1][1] === 6) {
        const [a] = runs.pop();
        runs[0] = [a, runs[0][1] + 7];
      }
      const name = (p) => short[order[p % 7]];
      return runs.map(([a, b]) => (b - a >= 2 ? `${name(a)}–${name(b)}` : b > a ? `${name(a)}, ${name(b)}` : name(a))).join(', ');
    },
    preset: (key) => strings.presets[key] || key,
    // An HVAC mode, in the card's words
    hvacMode: (mode) => strings.hvacModes[mode] || String(mode),
    // A word of a fan or vane value ("up", "swing") in the user's language, else as it is
    settingWord: (word) => strings.settingWords[String(word).toLowerCase()] ?? word,
    destination: (key) => strings.destinations[key] || key,
    // Minutes since midnight → "06:30" / "6:30 AM"; 1440 (end of day) → "24:00" in 24 h clocks
    time: (minutes) => (minutes === DAY_MIN && !hour12 ? '24:00' : timeFormat.format(at(minutes))),
    tick: (hour) => (hour12 ? hourFormat.format(at(hour * 60)) : `${hour}h`),
    number: (value) => {
      const n = Number(value);
      return numberFormat && Number.isFinite(n) ? numberFormat.format(n) : String(value);
    },
  };
}
const LS_KEY = 'chauffage-programme-card:shown';
const LS_CLIP = 'chauffage-programme-card:clip';
const LS_HISTORY = 'chauffage-programme-card:history';
const LS_GROUP = 'chauffage-programme-card:group-days';
const LS_LAYERS = 'chauffage-programme-card:all-layers';
const ICON_COPY = '<svg viewBox="0 0 24 24"><path d="M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z"/></svg>';
const ICON_OPEN = '<svg viewBox="0 0 24 24"><path d="M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z"/></svg>';
const ICON_MORE = '<svg viewBox="0 0 24 24"><path d="M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z"/></svg>';
const ICON_UP = '<svg viewBox="0 0 24 24"><path d="M7,15L12,10L17,15H7Z"/></svg>';
const ICON_DOWN = '<svg viewBox="0 0 24 24"><path d="M7,10L12,15L17,10H7Z"/></svg>';
const ICON_ZOOM = '<svg viewBox="0 0 24 24"><path d="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5M7,9H12V10H7V9M9,7H10V12H9V7Z"/></svg>';
const ICON_PASTE ='<svg viewBox="0 0 24 24"><path d="M19,20H5V4H7V7H17V4H19M12,2A1,1 0 0,1 13,3A1,1 0 0,1 12,4A1,1 0 0,1 11,3A1,1 0 0,1 12,2M19,2H14.82C14.4,0.84 13.3,0 12,0C10.7,0 9.6,0.84 9.18,2H5A2,2 0 0,0 3,4V20A2,2 0 0,0 5,22H19A2,2 0 0,0 21,20V4A2,2 0 0,0 19,2Z"/></svg>';

const toMin = (s) => {
  const [h, m] = String(s).split(':').map(Number);
  return h * 60 + (m || 0);
};
const toHM = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const pct = (m) => ((m / DAY_MIN) * 100).toFixed(3);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (x) => JSON.parse(JSON.stringify(x));
// Writes an element's HTML only when it changes: an update of Home Assistant then keeps the
// keyboard focus, and what is being clicked, in the parts that did not change
const HTML_OF = new WeakMap();
const setHtml = (el, html) => {
  if (HTML_OF.get(el) === html) return;
  HTML_OF.set(el, html);
  el.innerHTML = html;
};
// An admin of Home Assistant (a hass without a user, as in the tests, is an admin)
const isAdmin = (hass) => !(hass && hass.user && !hass.user.is_admin);
// What a user who is not an admin may change, as an admin chose for every such user (#99). Each
// access level includes the ones before it. An admin may always do everything.
const ACCESS_LEVELS = ['use', 'plan', 'set_up'];
const accessLevelOf = (data) => (data && ACCESS_LEVELS.includes(data.access_level) ? data.access_level : 'use');
const accessAllows = (hass, data, level) => isAdmin(hass)
  || ACCESS_LEVELS.indexOf(accessLevelOf(data)) >= ACCESS_LEVELS.indexOf(level);
// A write refused by the integration, in words: the access level, or the integration's message
function errorText(t, e) {
  if (e && e.code === 'unauthorized') return t('unauthorized');
  return t('error', { message: (e && (e.message || e.code)) || e });
}
// The day of a new schedule's week: eco all day
const NEW_DAY = [{ start: 0, preset: 'eco' }];
// An activation rule as the integration reads it (no schedule: the template gives it)
const plainRule = (r) => ({ template: r.template, schedule: r.schedule || null });
// HA dates: microseconds truncated to milliseconds (Safari rejects more than 3 decimals)
const parseDate = (s) => new Date(String(s).replace(/(\.\d{3})\d+/, '$1'));
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const todayIdx = () => (new Date().getDay() + 6) % 7;

// A slot is { start (minutes), preset, settings? } (#91). `settings` is what the slot sets besides
// its preset, only when it sets something: its HVAC mode, and the fan and the vanes of an air
// conditioner. The slot chooses the HVAC mode: heat, cool or heat/cool with a preset; off, fan
// only, dry or auto without one (preset null). The integration stores a slot as [start, preset] or
// [start, preset, settings]; the card's text form, in the clipboard and the tests, is
// "HH:MM preset", 'HH:MM preset {"hvac_mode":"cool"}' or 'HH:MM - {"hvac_mode":"off"}'.
// The HVAC modes, in the order of the first row of a slot: what the device does
const HVAC_ORDER = ['off', 'heat', 'cool', 'heat_cool', 'dry', 'auto', 'fan_only'];
// Those of a slot on a preset: the preset says how warm, for each of them
const SETPOINT_MODES = ['heat', 'cool', 'heat_cool'];
// Those of a slot without a preset: no setpoint
const NO_PRESET_MODES = ['off', 'fan_only', 'dry', 'auto'];
// The preset_mode values that mean a setpoint set by hand (Versatile Thermostat: "none")
const MANUAL_PRESETS = ['', 'none', 'manual', 'manuel'];
// A range of temperatures, as text: "19–24.5 °C"; "19–24.5°" with `unit` "°"
const rangeText = (low, high, loc, unit = ` ${loc.unit}`) => `${loc.number(low)}–${loc.number(high)}${unit}`;
const slotMode = (seg) => (seg && seg.settings && seg.settings.hvac_mode) || null;
const isOff = (seg) => slotMode(seg) === 'off';
const isFan = (seg) => slotMode(seg) === 'fan_only';
// An off, a fan-only, a dry and an auto slot have no preset
const hasNoPreset = (seg) => NO_PRESET_MODES.includes(slotMode(seg));
const sameSlot = (a, b) => (a.preset ?? null) === (b.preset ?? null)
  && JSON.stringify(a.settings || null) === JSON.stringify(b.settings || null);
const withSettings = (seg, settings) => (settings && Object.keys(settings).length ? { ...seg, settings } : (({ settings: _, ...rest }) => rest)(seg));
// The HVAC modes a slot may choose, and its settings as the integration accepts them, always in
// the same order (two slots are compared as text). An off slot sets nothing else
const SLOT_HVAC_MODES = HVAC_ORDER;
// The fan and the vanes of an air conditioner (#91, lot 3): the attributes a slot or a preset's
// value may set
const SETTING_ATTRS = ['fan_mode', 'swing_mode', 'swing_horizontal_mode'];
function slotSettings(settings) {
  if (!settings || typeof settings !== 'object') return null;
  if (settings.hvac_mode === 'off') return { hvac_mode: 'off' };
  const out = {};
  if (SLOT_HVAC_MODES.includes(settings.hvac_mode)) out.hvac_mode = settings.hvac_mode;
  for (const attr of SETTING_ATTRS) if (settings[attr] != null) out[attr] = settings[attr];
  return out;
}
// The fan and the vanes of a slot, without its HVAC mode
const airSettings = (seg) => { const { hvac_mode: _, ...air } = (seg && seg.settings) || {}; return air; };
// A slot with a preset: { start, preset, settings }, the settings in order, none left empty
const slotOf = (start, preset, settings) => withSettings({ start, preset }, slotSettings(settings));
// The slot turned off: off, and nothing else
const offSlot = (seg) => slotOf(seg.start, null, { hvac_mode: 'off' });
// The slot set to an HVAC mode without a preset: off, and nothing else; fan only, dry or auto,
// and it keeps its fan and its vanes
const noPresetSlot = (seg, mode) => (mode === 'off' ? offSlot(seg) : slotOf(seg.start, null, { ...airSettings(seg), hvac_mode: mode }));
// The settings a piece cut out of a slot keeps: none out of an off slot, the fan and the vanes
// out of another slot without a preset (the piece is on a preset), else all of them
const pieceSettings = (seg) => (isOff(seg) ? null : hasNoPreset(seg) ? airSettings(seg) : seg.settings);

// ---------- colors (#91) ----------
// Each preset has a heat color (its color) and a cool color, for its cooling slots: the one the
// user chose (cool_color), else a cool shade derived from its color. The hue moves into the blues and the indigos
// (200° to 250°, away from the cyan of fan only and from the purple of an override), in the order of the hues from
// red: the warm hues, where the presets' colors usually are, get the widest share. The shade
// stays dark enough for white text. The default presets' colors have cool colors of their own
// A hex color as [red, green, blue], each from 0 to 1; a grey for anything else
function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  const n = m ? parseInt(m[1], 16) : 0x9e9e9e;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
}
function hexToHsl(hex) {
  const [r, g, b] = hexToRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslToHex(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return `#${[f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
// The cool colors of the default presets' colors, chosen by hand so that they can be told apart
// from each other, from the heat colors, from the cyan of fan only and from the purple stripes of
// an override: a blue for comfort, a dark teal for eco, a navy for boost (its former lighter red too), a light indigo
// for frost protection (its former light blue too). Hue and lightness both differ
const DEFAULT_COOL_COLORS = { '#f57c00': '#1976d2', '#43a047': '#00796b', '#d32f2f': '#1a237e', '#e53935': '#1a237e', '#78909c': '#5c6bc0', '#29b6f6': '#5c6bc0' };
function derivedCoolColor(color) {
  const known = DEFAULT_COOL_COLORS[String(color || '').toLowerCase()];
  if (known) return known;
  const [h, s, l] = hexToHsl(color);
  const from = (h + 30) % 360; // the reds on both sides of 0° together
  const hue = from <= 90 ? 200 + (from / 90) * 30 : from <= 210 ? 230 + ((from - 90) / 120) * 12 : 242 + ((from - 210) / 150) * 8;
  return hslToHex(hue, Math.max(0.45, Math.min(0.8, s)), Math.max(0.3, Math.min(0.46, l)));
}
const coolColor = (preset) => (preset && preset.cool_color) || derivedCoolColor(preset && preset.color);
// The color of a preset in an HVAC mode: its cool color in cool, both in heat/cool
const presetColorIn = (preset, mode) => (mode === 'cool' ? coolColor(preset)
  : mode === 'heat_cool' ? `linear-gradient(135deg, ${preset.color} 50%, ${coolColor(preset)} 50%)` : preset.color);
// The color of a slot of a preset
const slotColor = (preset, seg) => presetColorIn(preset, slotMode(seg));
// The text of a chip filled with `colors` (hex; two for a heat/cool chip): white where it reads
// with a contrast of 4.5 at least on each of them (WCAG AA). Otherwise white or dark, the one
// that reads best on the color it reads worst on
const DARK_TEXT = 'rgba(0,0,0,.87)';
function luminance(hex) {
  return hexToRgb(hex)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
}
function chipTextColor(colors) {
  const worst = (text) => Math.min(...colors.map((c) => { const [hi, lo] = [luminance(c), text].sort((a, b) => b - a); return (hi + 0.05) / (lo + 0.05); }));
  const white = worst(1);
  // Dark text is black at 87 %: on a color, close to #212121
  return white >= 4.5 || white >= worst(luminance('#212121')) ? '#fff' : DARK_TEXT;
}
// The style of a preset's chip in an HVAC mode: its color, and a text that reads on it
const chipStyle = (preset, mode) => `background:${presetColorIn(preset, mode)};color:${chipTextColor(
  mode === 'cool' ? [coolColor(preset)] : mode === 'heat_cool' ? [preset.color, coolColor(preset)] : [preset.color])}`;

// A day's slots in order, the first one at 00:00, one slot per start time. Two slots in a row
// that are the same stay two slots: the user cut them (docs/decisions.md, "Card")
function normalize(segs) {
  const sorted = segs.slice().sort((a, b) => a.start - b.start);
  const out = [];
  for (const s of sorted) {
    if (out.length && out[out.length - 1].start === s.start) out[out.length - 1] = withSettings(s, s.settings);
    else out.push(withSettings(s, s.settings));
  }
  if (out.length) out[0].start = 0;
  return out.length ? out : [{ start: 0, preset: 'eco' }];
}
// The slots the card made the same join: a day copied to a thermostat that cannot follow every
// slot, a whole week set to heat or to cool
const joined = (segs) => normalize(segs).filter((s, i, all) => i === 0 || !sameSlot(all[i - 1], s));
// A day's slots copied elsewhere: without the mark of a piece the card cut (see _settle)
const copyOfDay = (segs) => clone(segs).map(({ cut: _, ...slot }) => slot);
// The slot at `idx` joins the slot before it when they are the same: the user removed what was
// between them
function joinAt(segs, idx) {
  if (idx > 0 && idx < segs.length && sameSlot(segs[idx - 1], segs[idx])) segs.splice(idx, 1);
}

// A slot from the integration ([start, preset, settings?]) or from its text form
function parseSlot(raw) {
  // An off slot and a fan-only slot have no preset, whatever was written with them
  const slot = (start, preset, settings) => {
    const set = slotSettings(settings);
    const none = set && NO_PRESET_MODES.includes(set.hvac_mode);
    return withSettings({ start, preset: none ? null : preset }, set);
  };
  if (Array.isArray(raw)) return slot(toMin(raw[0]), raw[1] == null ? '' : String(raw[1]), raw[2]);
  const m = String(raw).trim().match(/^(\S+)\s+(\S+)(?:\s+(\{.*\}))?$/);
  if (!m) return { start: NaN, preset: '' };
  let settings = null;
  try { settings = m[3] ? JSON.parse(m[3]) : null; } catch (e) { settings = null; }
  return slot(toMin(m[1]), m[2] === '-' ? '' : m[2], settings);
}

function parseDay(list) {
  if (!Array.isArray(list)) return [{ start: 0, preset: 'eco' }];
  return normalize(list.map(parseSlot).filter((s) => !isNaN(s.start) && (s.preset || hasNoPreset(s))));
}

const serializeSlot = (s) => `${toHM(s.start)} ${s.preset ?? '-'}${s.settings ? ` ${JSON.stringify(s.settings)}` : ''}`;
const serializeDay = (segs) => segs.map(serializeSlot);
// A slot as the integration stores it
const slotToArray = (s) => (s.settings ? [toHM(s.start), s.preset ?? null, s.settings] : [toHM(s.start), s.preset]);

// ---------- the HVAC mode (#91) ----------
// The slot chooses the HVAC mode: heat, cool or heat/cool with a preset; off, fan only, dry or
// auto without one. The preset says how warm, for each thermostat and for that HVAC mode.
// Home Assistant's icons of the HVAC modes
const HVAC_ICONS = { off: 'mdi:power', heat: 'mdi:fire', cool: 'mdi:snowflake', heat_cool: 'mdi:sun-snowflake-variant',
  auto: 'mdi:thermostat-auto', dry: 'mdi:water-percent', fan_only: 'mdi:fan' };
// Home Assistant's color of each HVAC mode (its state color), with the color it is by default.
// Off is grey, as an off slot
const OFF_COLOR = '#616161';
// The stripes of an override, everywhere Chauffage draws one (the schedule card, the thermostat
// card's chip, a row of the rooms card), with a white text
const OVERRIDE_STRIPES = 'repeating-linear-gradient(135deg, #7b1fa2 0 6px, #9c4dcc 6px 12px)';
const HVAC_COLORS = {
  off: OFF_COLOR,
  heat: 'var(--state-climate-heat-color, #ff5722)',
  cool: 'var(--state-climate-cool-color, #2196f3)',
  heat_cool: 'var(--state-climate-heat-cool-color, #ffc107)',
  dry: 'var(--state-climate-dry-color, #ff9800)',
  auto: 'var(--state-climate-auto-color, #4caf50)',
  fan_only: 'var(--state-climate-fan_only-color, rgb(0, 188, 212))',
};
const FAN_COLOR = HVAC_COLORS.fan_only;
const hvacColor = (mode) => HVAC_COLORS[mode] || OFF_COLOR;
// White is not legible on the light ones: dark text
const HVAC_LIGHT = ['heat_cool', 'dry', 'fan_only'];
const hvacStyle = (mode) => `background:${hvacColor(mode)};color:${HVAC_LIGHT.includes(mode) ? DARK_TEXT : '#fff'}`;
// A dry slot and an auto slot in a week and in a legend: Home Assistant's orange and green are
// close to the default colors of Comfort and Eco. So the slot is hatched in the color of its HVAC
// mode on a neutral base, never filled with it: it cannot be taken for a slot on a preset
const HVAC_HATCHED = ['dry', 'auto'];
const hvacSlotStyle = (mode) => (HVAC_HATCHED.includes(mode)
  ? `background:repeating-linear-gradient(135deg, color-mix(in srgb, ${hvacColor(mode)} 60%, transparent) 0 4px, transparent 4px 9px), var(--secondary-background-color, #e5e5e5);color:var(--primary-text-color)`
  : hvacStyle(mode));
// The color of an HVAC mode in the first row of a slot or of an override: off follows the theme
const modeColor = (mode) => (mode === 'off' ? 'var(--secondary-text-color, #727272)' : hvacColor(mode));
// The name of an HVAC mode, short, for a button: "Heat", "Cool", "Dry"
const MODE_LABELS = { off: 'hvacOff', heat: 'slotHeat', cool: 'slotCool', heat_cool: 'hvacHeatCool', dry: 'hvacDry', auto: 'hvacAuto', fan_only: 'hvacFan' };
const modeName = (loc, mode) => (loc.modeName ? loc.modeName(mode) : MODE_LABELS[mode] ? loc.t(MODE_LABELS[mode]) : loc.hvacMode(mode));
// A thermostat's state in Home Assistant, when Home Assistant has one
const stateOf = (hass, climate) => hass && hass.states && hass.states[climate];
// The words of the sentences of a thermostat's own blocks, the more-info block, a thermostat
// card and the end of an override on the schedule card: an HVAC mode is named in full, as Home Assistant names it next to them ("Chauffage",
// "Éteint"), else in the card's own full words. Labels keep the short names, as the buttons
function fullNames(loc, hass, climate) {
  const st = stateOf(hass, climate);
  const name = (mode) => {
    if (st && typeof hass.formatEntityState === 'function') {
      try {
        const known = hass.formatEntityState(st, mode);
        if (typeof known === 'string' && known && known !== mode) return known;
      } catch (e) { /* the card's own words */ }
    }
    return loc.hvacMode(mode);
  };
  return Object.assign(Object.create(loc), { modeName: name });
}
// Fan only, in a week, a legend and a chip: Home Assistant's color, with dark text (white is
// not legible on its cyan). The first row of a slot or of an override: one button per HVAC
// mode, the icon and the label centered in a box of one height
// One height and one radius for the HVAC mode buttons, the preset chips and the − and + of a
// temperature, in every block (the slot popover, the override block of the card, of a
// thermostat card and of the more-info dialog). The chosen HVAC mode is tinted with its color,
// as Home Assistant's own control does: a filled chip is a preset
// One box for every field of the cards: a text, a time, a temperature, a list. As high as a chip,
// with its radius
const FIELD_BOX = 'box-sizing:border-box; height:var(--chauffage-chip-h, 34px); font:inherit; font-size:13px; padding:0 8px; border-radius:8px;'
  + ' border:1px solid var(--divider-color); background:var(--card-background-color); color:var(--primary-text-color);';
// Five or six HVAC modes on a narrow block (a phone, a thermostat card): three columns, each as
// wide as its widest button, instead of rows of three, two, then one. Tight enough for
// "Chauffe/Clim" at 360 px. `scope`: what says the block is narrow
const COLS3_STYLE = (scope) => `
  ${scope}.mode-row.cols3 { display:grid; grid-template-columns:repeat(3, minmax(0, max-content)); column-gap:4px; }
  ${scope}.mode-row.cols3 .mode { padding:0 5px; gap:4px; min-width:0; }
  ${scope}.mode-row.cols3 .mode span { min-width:0; overflow:hidden; text-overflow:ellipsis; }
`;
const CHIP_STYLE = `
  :host { --chauffage-chip-h:34px; --chauffage-row-gap:10px; }
  .mode-row { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:0; }
  .mode-row .mode, .presets button { box-sizing:border-box; height:var(--chauffage-chip-h); min-height:0; display:inline-flex;
    align-items:center; justify-content:center; gap:5px; margin:0; padding:0 10px; border-radius:8px; font:inherit; font-size:13px;
    line-height:1; white-space:nowrap; cursor:pointer; }
  .mode-row .mode { border:1px solid var(--divider-color); background:none; color:var(--primary-text-color); }
  .mode-row .mode ha-icon { --mdc-icon-size:16px; width:16px; height:16px; display:flex; flex:none; }
  .mode-row .mode.on { border-color:var(--mode-color); -webkit-text-stroke:.4px currentColor; background:var(--secondary-background-color);
    background:color-mix(in srgb, var(--mode-color) 20%, transparent);
    color:color-mix(in srgb, var(--mode-color) 45%, var(--primary-text-color)); }
  /* The HVAC mode a new override would take: a dashed outline, no fill. A filled button reads
     as chosen */
  .mode-row .mode.default { border:1px dashed var(--secondary-text-color); background:none; }
  .mode-row .mode[disabled] { opacity:.45; cursor:default; }
  .presets { display:flex; flex-wrap:wrap; gap:6px; }
  /* Every chip in its full color: a faded chip reads as disabled. The chosen one has a ring */
  .presets button { border:0; color:#fff; }
  .presets button.on { box-shadow:0 0 0 2px var(--card-background-color), 0 0 0 4px var(--primary-text-color); font-weight:600; }
  .presets .off-chip { background:${OFF_COLOR}; }
  .presets .off-chip ha-icon, .presets .fan-chip ha-icon { --mdc-icon-size:14px; width:14px; height:14px; display:flex; flex:none; }
  .presets button.unsupported { outline:2px dashed var(--secondary-text-color); outline-offset:1px; }
  .unsupported, .btn.unsupported { border-style:dashed; }
  .pv-temp { display:inline-flex; align-items:center; gap:4px; }
  .pv-temp button[data-dir] { box-sizing:border-box; width:var(--chauffage-chip-h); height:var(--chauffage-chip-h); padding:0;
    display:inline-flex; align-items:center; justify-content:center; font:inherit; font-size:16px; line-height:1;
    border:1px solid var(--divider-color); border-radius:8px; background:var(--card-background-color);
    color:var(--primary-text-color); cursor:pointer; }
  .pv-temp input[type=text] { ${FIELD_BOX} width:56px; padding:0 6px; text-align:center; }
  .end-block { display:flex; flex-direction:column; gap:var(--chauffage-row-gap); padding-top:var(--chauffage-row-gap);
    border-top:1px solid var(--divider-color); }
  /* The line of a setpoint, the same in every block: its words, then a button to the presets */
  .setpoint-line { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; font-size:13px; }
  .setpoint-edit { box-sizing:border-box; height:var(--chauffage-chip-h); display:inline-flex; align-items:center; gap:5px;
    line-height:1; padding:0 10px; border:1px solid var(--divider-color); border-radius:8px; color:var(--primary-color); cursor:pointer; }
  .setpoint-edit ha-icon { --mdc-icon-size:16px; width:16px; height:16px; display:flex; flex:none; }
  .end-new, .off-end { font-size:.85em; }
  /* "until", before the field of an end: on the line of the field */
  .end-block label { height:var(--chauffage-chip-h); display:inline-flex; align-items:center; gap:6px; line-height:1; }
  .more-row { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; }
  .more-row select { ${FIELD_BOX} margin-left:auto; min-width:0; max-width:100%; }
`;
const FAN_STYLE = `
  .seg.fan, .presets button.fan-chip, .legend i.fan { background:${FAN_COLOR}; }
  .seg.fan, .presets button.fan-chip { color:${DARK_TEXT}; }
  ${CHIP_STYLE}
`;
const hvacIcon = (mode) => (mode ? `<ha-icon icon="${esc(HVAC_ICONS[mode] || 'mdi:thermostat')}"></ha-icon>` : '');
const hvacIconHtml = (mode) => (mode ? `<span class="m">${hvacIcon(mode)}</span>` : '');
// A number typed by hand, with either decimal separator ("20,5" or "20.5"); NaN for anything else
const parseDecimal = (text) => (String(text).trim() === '' ? NaN : Number(String(text).trim().replace(',', '.')));
// The HVAC modes a thermostat lists, and the ones that turn it on
const hvacModesOf = (hass, climate) => {
  const st = stateOf(hass, climate);
  const modes = st && Array.isArray(st.attributes.hvac_modes) ? st.attributes.hvac_modes.map(String) : null;
  return { modes, on: (modes || []).filter((m) => m !== 'off') };
};
// Whether Chauffage controls a thermostat's HVAC mode (#159): its own setting, else the house's,
// on by default. Without control, its slots and its overrides choose no HVAC mode, and the card
// offers none. `data`: the integration's data, else the data received last
function controlsHvac(climate, data = INTEGRATION.data) {
  const t = data && data.thermostats && data.thermostats[climate];
  if (t && typeof t.hvac_mode_control === 'boolean') return t.hvac_mode_control;
  return !data || data.hvac_mode_control !== false;
}
// A thermostat that heats and cools: a preset's value on it has a cooling setpoint
const isReversible = (hass, climate) => {
  const { on } = hvacModesOf(hass, climate);
  return on.includes('heat') && on.includes('cool');
};
// An air conditioner that only cools: no heating value means anything on it
const coolsOnly = (hass, climate) => {
  const { on } = hvacModesOf(hass, climate);
  return on.includes('cool') && !on.includes('heat');
};
// The whole week to heat or to cool (the week's menu): on a thermostat that lists both, and
// whose HVAC mode Chauffage controls
const slotModesOf = (hass, climate) => (isReversible(hass, climate) && controlsHvac(climate) ? ['heat', 'cool'] : []);
const listsMode = (hass, climate, mode) => hvacModesOf(hass, climate).on.includes(mode);
// Whether a thermostat takes a range of temperatures (Home Assistant's TARGET_TEMPERATURE_RANGE):
// heat/cool needs it
const supportsRange = (hass, climate) => {
  const st = stateOf(hass, climate);
  return !!st && (Number(st.attributes.supported_features) & 2) !== 0;
};
// The HVAC modes a slot on a preset may choose on a thermostat: heat, cool and heat/cool, the
// ones it lists (engine.setpoint_modes)
const setpointModesOf = (hass, climate) => {
  const { modes } = hvacModesOf(hass, climate);
  return SETPOINT_MODES.filter((m) => (modes || []).includes(m) && (m !== 'heat_cool' || supportsRange(hass, climate)));
};
// The HVAC modes of the first row of a slot or of an override, in order: the ones the
// thermostat lists. None when Chauffage does not control its HVAC mode
const rowModesOf = (hass, climate) => {
  if (!controlsHvac(climate)) return [];
  const { modes } = hvacModesOf(hass, climate);
  const set = setpointModesOf(hass, climate);
  return HVAC_ORDER.filter((m) => (modes || []).includes(m) && (!SETPOINT_MODES.includes(m) || set.includes(m)));
};
// Two rows, the HVAC mode then the presets, on a thermostat that lists more than one "on" HVAC
// mode. A heater keeps one row: Off, then the presets
const hasModeRow = (hass, climate) => rowModesOf(hass, climate).filter((m) => m !== 'off').length > 1;
// The HVAC mode of a slot on a thermostat, as the integration reads it (engine.slot_hvac_mode).
// Off, fan only, dry and auto are the slot's own. A slot on a preset keeps its HVAC mode when
// the thermostat can follow it. Otherwise, on a thermostat that cools, the slot heats, or cools
// when the thermostat does not heat. A thermostat that only heats carries no HVAC mode, unless
// the slot says heat and the thermostat lists another "on" HVAC mode. A thermostat whose HVAC
// modes are not known (unavailable): as stored. A thermostat whose HVAC mode Chauffage does not
// control: none
function slotModeOn(hass, climate, seg) {
  if (!controlsHvac(climate)) return null;
  const mode = slotMode(seg);
  if (NO_PRESET_MODES.includes(mode)) return mode;
  const { modes, on } = hvacModesOf(hass, climate);
  if (!modes || !modes.length) return mode;
  const choices = setpointModesOf(hass, climate);
  if (choices.includes(mode)) return on.length > 1 || mode !== 'heat' ? mode : null;
  if (!choices.length || (choices.length === 1 && choices[0] === 'heat')) return null;
  return choices.includes('heat') ? 'heat' : choices[0];
}
// A slot as it runs on a thermostat: with that HVAC mode. What the card draws, and what an edit
// writes
function slotOn(hass, climate, seg) {
  const mode = slotModeOn(hass, climate, seg);
  if (mode === slotMode(seg)) return seg;
  return withSettings(seg, slotSettings({ ...airSettings(seg), ...(mode ? { hvac_mode: mode } : {}) }));
}
const dayOn = (hass, climate, segs) => segs.map((seg) => slotOn(hass, climate, seg));
// What a preset means on a thermostat, for each HVAC mode: the integration's rule
// (engine.value_on), for a thermostat the integration does not know yet and for what a popover
// is about to save. When heating: preset_mode or temperature. When cooling, on a thermostat
// that cools: cool_preset_mode or cool_temperature. In heat/cool, on a thermostat that takes a
// range: target_temp_low and target_temp_high. `cell`: the value set by hand on the thermostat
function valueOn(preset, cell, hass, climate, usePresets = true) {
  const set = cell || {};
  const st = stateOf(hass, climate);
  const own = usePresets && st && (st.attributes.preset_modes || []).map(String).includes(preset.id) ? preset.id : null;
  const heat = preset.temperature ?? null;
  const cool = preset.cool_temperature ?? null;
  const out = {};
  if ('preset_mode' in set) out.preset_mode = set.preset_mode;
  else if ('temperature' in set) out.temperature = set.temperature;
  else if (heat != null) Object.assign(out, own ? { preset_mode: own } : { temperature: heat });
  if (listsMode(hass, climate, 'cool')) {
    if ('cool_temperature' in set) out.cool_temperature = set.cool_temperature;
    else if ('preset_mode' in set) out.cool_preset_mode = set.preset_mode;
    else if (cool != null) Object.assign(out, own ? { cool_preset_mode: own } : { cool_temperature: cool });
  }
  const low = 'temperature' in set ? set.temperature : heat;
  const high = 'cool_temperature' in set ? set.cool_temperature : cool;
  if (setpointModesOf(hass, climate).includes('heat_cool') && low != null && high != null && low < high) {
    out.target_temp_low = low;
    out.target_temp_high = high;
  }
  for (const attr of SETTING_ATTRS) if (attr in set) out[attr] = set[attr];
  return out;
}
// The HVAC modes a preset can be used in, from its value on a thermostat (engine.offered_modes):
// those it has a value for. The one place of the card that says so
function presetModes(value) {
  const v = value || {};
  const modes = [];
  if ('preset_mode' in v || 'temperature' in v) modes.push('heat');
  if ('cool_preset_mode' in v || 'cool_temperature' in v) modes.push('cool');
  if ('target_temp_low' in v && 'target_temp_high' in v) modes.push('heat_cool');
  return modes;
}
// The HVAC mode whose presets a thermostat is offered when a slot or an override says none: heat
// on a heater, cool on an air conditioner that only cools
const defaultSetpointMode = (hass, climate) => setpointModesOf(hass, climate)[0] || 'heat';
// The names of the fan and the vanes (SETTING_ATTRS), and the values the thermostat lists for
// each
const SETTING_LABELS = { fan_mode: 'fanMode', swing_mode: 'swingMode', swing_horizontal_mode: 'swingHorizontalMode' };
function settingOptionsOf(hass, climate) {
  const st = stateOf(hass, climate);
  const out = {};
  for (const attr of SETTING_ATTRS) {
    const list = st && st.attributes[`${attr}s`];
    if (Array.isArray(list) && list.length) out[attr] = list.map(String);
  }
  return out;
}
// An attribute's name: the card's own, short ("Fan", "Vanes"). Home Assistant's names are too
// long for a popover
const attributeName = (attr, loc) => loc.t(SETTING_LABELS[attr]);
// The name Home Assistant gives a value of a climate attribute (a preset, a fan or a vane value),
// as its own dialogs show it: the entity's own translation, else the climate domain's; null
// without one
function haValueName(hass, climate, attr, value) {
  const st = stateOf(hass, climate);
  if (st && typeof hass.formatEntityAttributeValue === 'function') {
    try {
      const name = hass.formatEntityAttributeValue(st, attr, value);
      if (typeof name === 'string' && name && name !== String(value)) return name;
    } catch (e) { /* the next source */ }
  }
  if (hass && typeof hass.localize === 'function') {
    try {
      const name = hass.localize(`component.climate.entity_component._.state_attributes.${attr}.state.${value}`);
      if (typeof name === 'string' && name) return name;
    } catch (e) { /* the raw value */ }
  }
  return null;
}
// One of a thermostat's own presets, named as Home Assistant names it, else in the card's words
const ownPresetName = (hass, climate, value, loc) => haValueName(hass, climate, 'preset_mode', value) || loc.preset(value);
// A value's name: Home Assistant's own (since HA 2023.9), else the raw value made readable:
// "1_up" reads "1 up"
function attributeValue(hass, climate, attr, value, loc) {
  const known = haValueName(hass, climate, attr, value);
  if (known) return known;
  // "1_up" reads "1 up", and the common words of a vane value in the user's language ("1 haut")
  const text = String(value).replace(/_/g, ' ').split(' ').map((word) => loc.settingWord(word)).join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
// The thermostat's current state, to capture into a preset's value (#91, lot 3): the
// intent on a Versatile Thermostat (requested_state), not its protection. Null while unavailable.
function captureState(hass, climate) {
  const st = stateOf(hass, climate);
  if (!st || ['unavailable', 'unknown'].includes(st.state)) return null;
  const a = st.attributes;
  const requested = isVtherm(hass, climate) && a.requested_state && typeof a.requested_state === 'object' ? a.requested_state : null;
  const hvac = requested && requested.hvac_mode ? String(requested.hvac_mode) : st.state;
  const preset = requested && requested.preset != null ? String(requested.preset) : a.preset_mode != null ? String(a.preset_mode) : null;
  const manual = !preset || MANUAL_PRESETS.includes(preset.toLowerCase());
  const temperature = requested && manual && requested.target_temperature != null ? Number(requested.target_temperature) : a.temperature;
  const settings = {};
  const options = settingOptionsOf(hass, climate);
  for (const attr of SETTING_ATTRS) if (attr in options && a[attr] != null) settings[attr] = String(a[attr]);
  return { hvac, preset: manual ? null : preset, temperature: temperature != null ? Number(temperature) : null, settings };
}

// The fan and the vanes a slot or a preset's value sets, in words: "Fan 3 · Vanes Swing"
function settingsText(hass, climate, loc, settings) {
  return SETTING_ATTRS.filter((attr) => settings && attr in settings)
    .map((attr) => `${attributeName(attr, loc)} ${attributeValue(hass, climate, attr, settings[attr], loc)}`).join(' · ');
}

// The "More settings" of a slot's popover and of a preset's value (#91, lot 3), on an air
// conditioner: one select per fan or swing attribute the thermostat lists, folded; the summary
// lists the values set. `defaults`: the values the preset's value gives a slot; `field`: the
// attribute of the selects
// The choice that sets no fan or no vanes: the thermostat gets its own back. In brackets, the
// value it gets back when it is known: the one Chauffage keeps for it, else the one it shows
function ownSettingText(hass, climate, attr, loc) {
  const kept = dataSource(hass).ownSettings(climate)[attr];
  const st = stateOf(hass, climate);
  const value = kept ?? (st && st.attributes ? st.attributes[attr] : null);
  return value == null || value === '' ? loc.t('keep') : loc.t('keepValue', { value: attributeValue(hass, climate, attr, value, loc) });
}

function moreSettingsHtml(hass, climate, loc, settings, defaults, open, field = 'data-slot-setting', direct = []) {
  const t = loc.t;
  const options = settingOptionsOf(hass, climate);
  const attrs = SETTING_ATTRS.filter((attr) => attr in options || (settings && attr in settings));
  if (!attrs.length) return '';
  const row = (attr) => {
    const value = settings && settings[attr];
    const listed = options[attr] || [];
    const unsupported = value && !listed.includes(value);
    // Nothing set: the preset's value, else the thermostat gets its own back
    const fallback = defaults && defaults[attr] ? t('fromPreset', { value: attributeValue(hass, climate, attr, defaults[attr], loc) }) : ownSettingText(hass, climate, attr, loc);
    const items = [`<option value=""${!value ? ' selected' : ''}>${esc(fallback)}</option>`]
      .concat(unsupported ? [`<option value="${esc(value)}" class="unsupported" selected>${esc(t('unsupported', { value: attributeValue(hass, climate, attr, value, loc) }))}</option>`] : [])
      .concat(listed.map((v) => `<option value="${esc(v)}"${value === v ? ' selected' : ''}>${esc(attributeValue(hass, climate, attr, v, loc))}</option>`));
    return `<label class="more-row"><span>${esc(attributeName(attr, loc))}</span>
      <select ${field}="${attr}"${listed.length ? '' : ' disabled'}>${items.join('')}</select></label>`;
  };
  // `direct`: the settings shown at once, not folded (the fan speed of a fan-only or dry slot)
  const shown = attrs.filter((attr) => direct.includes(attr));
  const folded = attrs.filter((attr) => !direct.includes(attr));
  const sight = shown.length ? `<div class="more-rows direct">${shown.map(row).join('')}</div>` : '';
  if (!folded.length) return sight;
  const foldedSettings = Object.fromEntries(Object.entries(settings || {}).filter(([attr]) => folded.includes(attr)));
  const set = folded.filter((attr) => attr in foldedSettings);
  const summary = settingsText(hass, climate, loc, foldedSettings) || t('moreSettings');
  // The summary is a button: it unfolds the rows, and says so with a chevron
  return `${sight}<details class="more"${open || set.length ? ' open' : ''}><summary><span>${esc(summary)}</span><ha-icon icon="mdi:chevron-down"></ha-icon></summary><div class="more-rows">${folded.map(row).join('')}</div></details>`;
}

// The capture button (#91, lot 3): fills the popover of a preset's value from the thermostat's
// current state
function captureButtonHtml(hass, climate, loc) {
  const t = loc.t;
  const unavailable = !captureState(hass, climate);
  const label = unavailable ? t('unsupported', { value: t('capture') }) : t('capture');
  return `<button class="btn capture" data-act="capture"${unavailable ? ' disabled' : ''}><ha-icon icon="mdi:eyedropper-variant"></ha-icon> ${esc(label)}</button>`;
}

// Days in display order, the days of the same key on one row: [[0, 1, 2, 3, 4], [5, 6]]
function rowsOfDays(order, keyOf) {
  const rows = new Map();
  for (const d of order) {
    const key = keyOf(d);
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(d);
  }
  return [...rows.values()];
}

// ---------- schedule layers ----------

// A layer's day from the integration ([["HH:MM", preset | null], …]): its slots, in minutes; a
// slot without a preset is where the layer has nothing (the layers below show through)
function parseLayerDay(list) {
  return (Array.isArray(list) ? list : [])
    .map(([t, p]) => ({ start: toMin(t), preset: p || null }))
    .filter((s) => !isNaN(s.start))
    .sort((a, b) => a.start - b.start);
}

// A layer's day as blocks [{ start, end, preset }], from its slots (parseLayerDay)
function layerBlocks(slots) {
  return slots.map((s, i) => ({ start: s.start, end: i < slots.length - 1 ? slots[i + 1].start : DAY_MIN, preset: s.preset }))
    .filter((b) => b.preset !== null && b.end > b.start);
}

// The layers of a schedule that apply now with something on a day, from the lowest of the stack:
// [{ layer, blocks }]. `blocksOf(layer)`: its blocks that day
function applyingStack(src, schedule, blocksOf) {
  const layers = src.layers(schedule);
  return src.layersApplying()
    .map((id) => layers.find((l) => l.id === id))
    .filter(Boolean)
    .map((layer) => ({ layer, blocks: blocksOf(layer) }))
    .filter(({ blocks }) => blocks.length)
    .reverse();
}

// The tooltip of a layer's title: its name, and when it applies
const layerTitle = (layer) => (layer.condition ? `${layer.name}\n${layer.condition}` : layer.name);

// The lane of each block of a stack: the one that wins at the bottom, and a new lane only where
// blocks collide in time. { laneOf: Map(block -> lane), depth: how many lanes }
function stackLanes(stack) {
  const laneOf = new Map();
  const lanes = [];
  for (const { blocks } of [...stack].reverse()) {
    for (const block of blocks) {
      let lane = lanes.findIndex((taken) => !taken.some((b) => block.start < b.end && b.start < block.end));
      if (lane < 0) lane = lanes.push([]) - 1;
      lanes[lane].push(block);
      laneOf.set(block, lane);
    }
  }
  return { laneOf, depth: lanes.length };
}

// What a day needs to know to make room for a stack (.bar)
const stackStyle = (stack) => (stack.length ? ` style="--count:${stackLanes(stack).depth}"` : '');

// A stack drawn over a day, each block in its lane (.layer-block). `presetOf(id)`: { name, color }
function stackHtml(stack, presetOf, loc) {
  const { laneOf } = stackLanes(stack);
  return stack.map(({ layer, blocks, state }) => blocks.map((block) => {
    const { start, end, preset } = block;
    const lane = laneOf.get(block);
    const p = presetOf(preset);
    const title = `${layer.name} · ${loc.time(start)} → ${loc.time(end)} · ${p.name}`;
    return `<div class="layer-block${state ? ` ${state}` : ''}" data-layer="${esc(layer.id)}" data-preset="${esc(preset)}" data-lane="${lane}" style="--lane:${lane};left:${pct(start)}%;width:${pct(end - start)}%;background:${p.color}" title="${esc(title)}"><span>${esc(layer.name)}</span></div>`;
  }).join('')).join('');
}

// The slots the integration stores for a layer's blocks: [["HH:MM", preset | null], …], nothing
// (null) where no block is drawn
function layerSlots(blocks) {
  const out = [];
  let at = 0;
  for (const b of blocks.slice().sort((x, y) => x.start - y.start)) {
    if (b.start > at || !out.length) {
      if (b.start > at) out.push([toHM(at), null]);
    }
    out.push([toHM(b.start), b.preset]);
    at = b.end;
  }
  if (at < DAY_MIN) out.push([toHM(at), null]);
  // Two slots in a row with the same preset are one
  return out.filter((slot, i) => i === 0 || slot[1] !== out[i - 1][1]);
}

// ---------- overrides (shared by the card and the more-info block) ----------

// The piece of an override drawn on a row of days: today's, or the last one (where it ends, with
// its handle), or the first of the row (the pieces start today: none is past)
function rowPiece(pieces, days) {
  const inRow = pieces.filter((p) => days.includes(p.day));
  return inRow.find((p) => p.day === todayIdx()) || inRow.find((p) => p.isLast) || inRow[0];
}

// Splits an override into one piece per day (today + 6 days), in minutes of the time of day like
// the slots: on the days the clocks change, the time elapsed since midnight is an hour off (#43)
function overridePieces(d) {
  if (!d) return [];
  const startsAt = parseDate(d.start);
  const endsAt = parseDate(d.end);
  const day0 = new Date();
  day0.setHours(0, 0, 0, 0);
  const pieces = [];
  for (let i = 0; i < 7; i++) {
    const d0 = new Date(day0);
    d0.setDate(d0.getDate() + i);
    const d1 = new Date(d0);
    d1.setDate(d1.getDate() + 1);
    const s = startsAt > d0 ? startsAt : d0;
    const e = endsAt < d1 ? endsAt : d1;
    if (e > s) {
      const start = minutesOf(s);
      let end = e < d1 ? minutesOf(e) : DAY_MIN;
      // Ending in the hour played twice when the clocks go back, before its start by the clock:
      // drawn from its start for its length
      if (end <= start) end = Math.min(DAY_MIN, start + Math.round((e - s) / 60000));
      pieces.push({
        day: (d0.getDay() + 6) % 7,
        start,
        end,
        d0,
        isLast: endsAt <= d1,
      });
    }
  }
  return pieces;
}

const DEFAULT_LOCALE = makeLocale(null, 'en');

// A target is a partial state of the thermostat, as a scene holds it (#91): { preset_mode } or
// { temperature }, as the integration stores what a preset means on a thermostat and what an
// override sets. Its kind, "preset" or "temperature".
const targetKind = (target) => (target && 'temperature' in target ? 'temperature' : 'preset');

// The override's value: Off when it turns the thermostat off (whatever preset it restarts on),
// else the preset picked (`d.preset`, among `presets`), its temperature or the thermostat's own
// preset, else the HVAC mode it turns the thermostat on in
function overrideLabel(d, locale = DEFAULT_LOCALE, presets = []) {
  if (!d) return '';
  const target = d.target || {};
  if (target.hvac_mode === 'off') return modeName(locale, 'off');
  const picked = d.preset && presets.find((p) => p.id === d.preset);
  if (picked) return picked.name;
  // Heat/cool with a range set by hand: "19–24.5 °C"
  if ('target_temp_low' in target && 'target_temp_high' in target && !('temperature' in target) && !('preset_mode' in target)) {
    return rangeText(target.target_temp_low, target.target_temp_high, locale);
  }
  if ('temperature' in target) return `${locale.number(target.temperature)} ${locale.unit}`;
  if ('preset_mode' in target) return locale.preset(target.preset_mode);
  return target.hvac_mode ? modeName(locale, target.hvac_mode) : '';
}
// An override that turns the thermostat off
const isOffOverride = (d) => !!d && !!d.target && d.target.hvac_mode === 'off';
// The HVAC mode an override turns the thermostat on in, when it sets one
const overrideHvac = (d) => (d && d.target && d.target.hvac_mode && d.target.hvac_mode !== 'off' ? d.target.hvac_mode : null);
// The same, when it takes a setpoint: heat, cool or heat/cool
const setpointHvac = (d) => (SETPOINT_MODES.includes(overrideHvac(d)) ? overrideHvac(d) : null);

const minutesOf = (date) => date.getHours() * 60 + date.getMinutes();

// Where the tag of an override goes on its bar, from what was measured (left and right edges,
// in pixels): `tag` (its width), the override's block, the bar, and the labels the slots show.
// After the block ('') when it covers no label and stays in the bar; else before it; else
// above the bar, from the block's left edge, or from its right edge when it would leave the bar
// The gaps of the stylesheet (.override-tag), counted from the block's border
const TAG_AFTER = 10; // past the handle of the override's end
const TAG_BEFORE = 2;
const TAG_MARGIN = 3; // between the tag and a label
function tagSide(tag, block, bar, labels) {
  const free = (left) => left >= bar.left && left + tag.width <= bar.right
    && !labels.some((l) => l.left < left + tag.width + TAG_MARGIN && l.right > left - TAG_MARGIN);
  if (free(block.right + TAG_AFTER)) return '';
  if (free(block.left - TAG_BEFORE - tag.width)) return 'before';
  return block.left + tag.width <= bar.right ? 'above' : 'above end';
}

// ---------- stepped fields: a time, a duration ----------
// One field for a value in minutes, typed or moved by small arrows (#63, #83). A text field, read
// when it is left or on Enter. Its small arrows, like those of <input type="time">, and the arrow
// keys move the value by the field's step. A kind (STEPPED_KINDS) says how to show, read and move
// its value:
// - a time, in the format of the user's profile: a browser shows <input type="time"> in the format
//   of its own language. "1225" gives 12:25. The arrow keys on its hours move it by an hour, on
//   AM / PM by 12 hours;
// - a duration, from `min` to `max`, moved by `step` by its arrows: "2 h 45", read as a time is:
//   "245", "2:45", "2h45" and "2 h 45" give 2 h 45.

const STEPPED_KINDS = {
  time: {
    format: (m, loc) => loc.time(m),
    read: (el, loc) => typedTime(el, loc),
    // A time moved past midnight goes round the clock
    fit: (m) => ((m % DAY_MIN) + DAY_MIN) % DAY_MIN,
    valid: () => true,
    // As wide as the longest time of the profile's format ("10:45 PM", "10:45 p. m.")
    widest: (loc) => loc.time(22 * 60 + 45),
    titles: (step, loc) => [loc.t('later', { duration: durationText(step, loc) }), loc.t('earlier', { duration: durationText(step, loc) })],
    arrowKey: arrowInTime,
  },
  duration: {
    format: (m, loc) => roundDurationText(m, loc),
    read: (el) => typedDuration(el.value),
    fit: (m, el) => Math.min(Number(el.dataset.max), Math.max(Number(el.dataset.min), m)),
    // Any whole number of minutes in the range: the step is the arrows' only
    valid: (m, el) => m >= Number(el.dataset.min) && m <= Number(el.dataset.max),
    widest: (loc) => roundDurationText(23 * 60 + 45, loc),
    titles: (step, loc) => [loc.t('longer', { duration: durationText(step, loc) }), loc.t('shorter', { duration: durationText(step, loc) })],
    arrowKey: null, // the field's step, wherever the caret is
  },
};
const kindOf = (el) => STEPPED_KINDS[el.dataset.kind] || STEPPED_KINDS.time;

// A stepped field of a `kind`, on `minutes`. `attr`: the attributes that say what it is for.
function steppedField(kind, attr, minutes, loc, step, disabled = false) {
  const off = disabled ? ' disabled' : '';
  const k = STEPPED_KINDS[kind];
  // Out of the Tab order: the arrow keys do the same from the field
  const button = (dir, icon, title) => `<button type="button" class="time-step" data-time-step="${dir}" tabindex="-1" title="${esc(title)}" aria-label="${esc(title)}"${off}>${icon}</button>`;
  // Counting a character of Chinese or Japanese as two
  const width = [...k.widest(loc)].reduce((n, c) => n + (c >= '⺀' ? 2 : 1), 0);
  const [up, down] = k.titles(step, loc);
  // The number keypad on a phone, on a 12 h clock too: a time typed without AM / PM keeps the period
  return `<span class="time-field"><input type="text" class="time" style="width:calc(${width}ch + 2px)" inputmode="numeric"
    autocomplete="off" ${attr} data-kind="${kind}" data-step="${step}" data-minutes="${minutes}"${off} value="${esc(k.format(minutes, loc))}"><span
    class="time-spin">${button(1, ICON_UP, up)}${button(-1, ICON_DOWN, down)}</span></span>`;
}

function timeField(attr, minutes, loc, step) {
  return steppedField('time', attr, minutes, loc, step);
}

// A duration field, from `min` to `max` minutes by `step`: the duration of a change by hand, in
// the settings dialog
function durationField(attr, minutes, loc, { step, min, max, disabled = false }) {
  return steppedField('duration', `${attr} data-min="${min}" data-max="${max}"`, minutes, loc, step, disabled);
}

// A duration typed by hand, read as a time is (parseTime), as hours and minutes: "4" is 4 h 00,
// "0040" 40 min, "245" and "2:45" 2 h 45, up to "24" (24 h), with no AM / PM. A duration under an
// hour reads as the field shows it too: "45 min". Null if it is not a duration.
function typedDuration(text) {
  const shown = /^\s*(\d{1,2})\s*min\s*$/i.exec(text);
  if (shown) return Number(shown[1]);
  const t = parseTime(text, [], { hours: 24, ampm: false });
  return t && t.h * 60 + t.m;
}

// A time typed by hand, read the way people write it: "1225", "12:25", "12.25", "12h25", "7" (7:00),
// "730" (7:30), with or without AM / PM, before or after: "7p", "7:30 pm", or the words of the
// user's language (`periods`, from Intl). Returns { h, m, pm }, pm being null when neither AM nor PM
// is typed; null if it is not a time. `hours`: the most hours without AM / PM; `ampm`: false for a
// duration, which has none.
function parseTime(text, periods = [], { hours = 23, ampm = true } = {}) {
  const compact = (s) => String(s).toLowerCase().replace(/[\s.]/g, '');
  let rest = compact(text);
  let pm = null;
  const words = (ampm ? [...periods.map((w, i) => [compact(w), i === 1]), ['am', false], ['pm', true], ['a', false], ['p', true]] : [])
    .filter(([w]) => w)
    .sort((a, b) => b[0].length - a[0].length);
  for (const [w, isPm] of words) {
    if (rest.endsWith(w)) rest = rest.slice(0, -w.length);
    else if (rest.startsWith(w)) rest = rest.slice(w.length);
    else continue;
    pm = isPm;
    break;
  }
  const r = /^(\d{1,2})(?:[:h]?(\d{2}))?h?$/.exec(rest);
  if (!r) return null;
  const h = Number(r[1]);
  const m = r[2] ? Number(r[2]) : 0;
  if (m > 59 || h > (pm === null ? hours : 12) || (pm !== null && h < 1)) return null;
  return { h, m, pm };
}

// The time typed in a time field, in minutes since midnight; null if it is not a time. On a 12 h
// clock, a time from 1 to 11 typed without AM / PM keeps the period the field had, and 12 is noon.
function typedTime(el, loc) {
  // The end of a slot may be 24:00, the end of the day (`data-day-end`); 24:15 is not a time
  const t = parseTime(el.value, loc.periods, { hours: 'dayEnd' in el.dataset ? 24 : 23 });
  if (!t || (t.h === 24 && t.m)) return null;
  const keep = loc.hour12 && t.h >= 1 && t.h <= 12 ? t.h === 12 || Number(el.dataset.minutes) >= 12 * 60 : null;
  const pm = t.pm ?? keep;
  return (pm === null ? t.h : (t.h % 12) + (pm ? 12 : 0)) * 60 + t.m;
}

// How far a time moves for a move of `delta` minutes onto the multiples of `grid`
// (11:47 + 15 min: + 13 min, to 12:00)
const moveBy = (m, delta, grid = 1) => (delta > 0 ? Math.floor(m / grid) : Math.ceil(m / grid)) * grid + delta - m;

// The value of a stepped field moved by its arrows: `move(minutes, step)` gives how far. The field
// keeps how far its arrows moved it (`moved`, in minutes), for the end of an override. False if
// the field holds no value.
function moveField(el, loc, move) {
  const k = kindOf(el);
  const m = k.read(el, loc);
  if (m === null) return false;
  const to = k.fit(m + move(m, Number(el.dataset.step)), el);
  el.dataset.moved = Number(el.dataset.moved || 0) + to - m;
  el.value = k.format(to, loc);
  return true;
}

// ↑ / ↓ in a time field: on the hours, an hour; on the minutes, the field's step; elsewhere on a
// 12 h clock (AM / PM), 12 hours. The hours and minutes are the first two groups of digits, as the
// separator depends on the language ("08:30", "08.30", "08 h 30").
function arrowInTime(el, dir, loc) {
  const pos = el.selectionStart || 0;
  const [hours, minutes] = [...el.value.matchAll(/\d+/g)].map((r) => [r.index, r.index + r[0].length]);
  const on = (part) => part && pos >= part[0] && pos <= part[1];
  return (m, step) => {
    if (on(hours)) return 60 * dir;
    if (loc.hour12 && !on(minutes)) return 12 * 60 * dir;
    return moveBy(m, step * dir, step);
  };
}

// ↑ / ↓ in a stepped field: by the kind's own rule, else by the field's step
function arrowInField(e, loc) {
  const el = e.target;
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  const dir = e.key === 'ArrowUp' ? 1 : -1;
  const k = kindOf(el);
  const pos = el.selectionStart || 0;
  const move = k.arrowKey ? k.arrowKey(el, dir, loc) : (m, step) => moveBy(m, step * dir, step);
  if (!moveField(el, loc, move)) return;
  e.preventDefault();
  if (k.arrowKey) el.setSelectionRange(pos, pos);
}

// A stepped field left (or Enter, or its small arrows): `apply(minutes)` once per new value, and
// the value shown again in its format. Then the redraws held back while it was typed in are done.
// A value that is not one is shown again as it was; with `refuse`, a value the kind does not
// accept (a duration out of range) too, and `refuse()` says why.
function timeFieldDone(host, el, apply, refuse = null) {
  const k = kindOf(el);
  const minutes = k.read(el, host._loc);
  if (refuse && (minutes === null || !k.valid(minutes, el))) {
    el.value = k.format(Number(el.dataset.minutes), host._loc);
    delete el.dataset.moved;
    refuse();
  } else if (minutes === null) host._redrawLater = true;
  else {
    el.value = k.format(minutes, host._loc);
    if (minutes !== Number(el.dataset.minutes) || Number(el.dataset.moved)) {
      el.dataset.minutes = minutes; // applied once
      apply(minutes);
      delete el.dataset.moved;
    }
  }
  if (!host._redrawLater) return;
  host._redrawLater = false;
  host._render();
}

// The end of an override typed in its field: moved by the arrows, the end moves by as much (it
// does not jump to tomorrow, nor lose the days of an end in three days); typed, the next time it
// is that time. An end before now + a step is then raised to it.
const endOfField = (el, minutes) => (Number(el.dataset.moved)
  ? endMovedBy(el.dataset.endsAt, Number(el.dataset.moved))
  : nextAtMinutes(minutes));

// The end of an override moved by `min` minutes (its arrows, its +30 min button)
const endMovedBy = (end, min) => new Date(parseDate(end).getTime() + min * 60000);

// A Versatile Thermostat, recognized by its integration as the integration's Runtime.current does
const isVtherm = (hass, climate) => ((hass.entities || {})[climate] || {}).platform === 'versatile_thermostat';

// Why a thermostat protects itself (a Versatile Thermostat's window or auto start/stop), as the
// integration says it (#91): { short, long } texts, or null. `requested`: the name of the preset
// it restarts on, after the cause. Also while the window keeps it heating at its frost setpoint
function causeText(src, climate, loc, requested) {
  const cause = src.cause(climate);
  if (!cause) return null;
  const key = cause === 'window' ? 'offWindow' : 'offAutoStop';
  return { short: loc.t(`${key}Short`), long: requested ? `${loc.t(key)} · ${requested}` : loc.t(key) };
}

// An element with role="link" (a row of the panel's lists, a link in a text) opens with Enter, and
// a row with Space too, as a link of Home Assistant
function linksByKeyboard(root) {
  root.addEventListener('keydown', (e) => {
    const link = e.target;
    if (!link.matches || !link.matches('[role="link"]')) return;
    if (e.key !== 'Enter' && !(e.key === ' ' && link.matches('.th-row'))) return;
    e.preventDefault();
    link.click();
  });
}

// The listeners of the time fields of a card's shadow root. `done(field, next)` applies a field's
// time (`next`: the field Tab goes to, if any).
function listenTimeFields(host, done) {
  const root = host.shadowRoot;
  const isTime = (el) => el && el.matches && el.matches('input.time');
  root.addEventListener('focusout', (e) => { if (isTime(e.target)) done(e.target, e.relatedTarget); });
  // Typed: the time is the one typed, not moved (the end of an override)
  root.addEventListener('input', (e) => { if (isTime(e.target)) delete e.target.dataset.moved; });
  root.addEventListener('keydown', (e) => {
    if (!isTime(e.target)) return;
    if (e.key === 'Enter') e.target.blur(); // applied on leaving the field
    else arrowInField(e, host._loc);
  });
  // The small arrows: the field keeps the focus (a redraw would take the button away before its click)
  root.addEventListener('mousedown', (e) => { if (e.target.closest('.time-step')) e.preventDefault(); });
  root.addEventListener('click', (e) => {
    const button = e.target.closest('.time-step');
    if (!button) return;
    const el = button.closest('.time-field').querySelector('input.time');
    const dir = Number(button.dataset.timeStep);
    if (!moveField(el, host._loc, (m, step) => moveBy(m, step * dir, step))) return;
    if (root.activeElement === el) el.blur(); // applied by its focusout
    else done(el);
  });
}

// The moment at `minutes` (time of day) of the day starting at `day0`; DAY_MIN is the next midnight.
// On the days the clocks change: a time played twice is its first occurrence, or the second one if
// the first is before `notBefore`; a time skipped is the moment the clocks went forward.
function atMinutes(day0, minutes, notBefore = null) {
  const at = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate(), 0, minutes);
  if (minutes >= DAY_MIN) return at;
  if (minutesOf(at) !== minutes) {
    let t = at.getTime();
    while (minutesOf(new Date(t - 60000)) > minutes) t -= 60000;
    return new Date(t);
  }
  const nextDay = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() + 1);
  const again = new Date(at.getTime() + (nextDay.getTimezoneOffset() - at.getTimezoneOffset()) * 60000);
  return notBefore && at < notBefore && again > at && minutesOf(again) === minutes ? again : at;
}

// The next occurrence of `minutes` (time of day) after now: today, otherwise tomorrow
function nextAtMinutes(minutes) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const at = atMinutes(today, minutes, now);
  return at > now ? at : atMinutes(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), minutes, now);
}

function durationText(min, locale = DEFAULT_LOCALE) {
  return min >= 60
    ? locale.t('duration', { h: Math.floor(min / 60), mm: String(min % 60).padStart(2, '0') })
    : `${min} min`;
}

// A duration in a sentence: "2 h" for whole hours, else as durationText ("1 h 30", "45 min")
function roundDurationText(min, locale = DEFAULT_LOCALE) {
  return min >= 60 && min % 60 === 0 ? locale.t('hours', { h: min / 60 }) : durationText(min, locale);
}

// Why an override from a change by hand ends then (#83): "at the next slot", "2 h after the change",
// or "no slot ahead" (kept a week until the next slot). '' for an end chosen on the card, the panel
// or by the service
function endReasonText(d, loc) {
  if (d.ends_at === 'next_slot') return loc.t('endsNextSlot');
  if (d.ends_at === 'no_next_slot') return loc.t('endsNoNextSlot');
  if (d.ends_at !== 'duration') return '';
  const minutes = Math.round((parseDate(d.end) - parseDate(d.start)) / 60000);
  return loc.t('endsAfter', { duration: roundDurationText(minutes, loc) });
}

// ---------- data sources ----------
// The card reads and writes through the Chauffage integration's websocket API. The source gives
// the data in the format the card works with: schedules by id, "HH:MM preset" slots,
// overrides as { target: { preset_mode } | { temperature }, start, end }.

// ---------- history of the measured temperature ----------
const HISTORY_DAYS = 7;
const HISTORY_MAX_AGE = 5 * 60000; // reloaded every 5 minutes while shown
const RECORDER_DELAY = 60000; // the last minute is loaded again (not written by the recorder yet)
const SETPOINT_MARGIN = 3; // °: a setpoint this close to the measured temperatures widens the scale
const MEASURE_RAMP = 15; // minutes: a measured change after a steady time is drawn as a slope over this
const temperatureOf = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

// Value of a curve ([minute, value] points, each value held until the next point) at a minute, if covered
function curveValue(line, m) {
  if (!line.length || m < line[0][0] || m > line[line.length - 1][0]) return null;
  return line.filter(([at]) => at <= m).pop()[1];
}

/**
 * Home Assistant's own history (compressed format of `history/history_during_period`: `s` state,
 * `a` attributes, `lu` time in seconds, `lc` when different) → the rows of `chauffage/history`:
 * [time (s), measured, target], null while the thermostat is unavailable.
 */
function rowsOfStates(raw) {
  const out = {};
  for (const [entity, states] of Object.entries(raw || {})) {
    out[entity] = (Array.isArray(states) ? states : []).map((st) => {
      const off = ['unavailable', 'unknown'].includes(st.s);
      const a = st.a || {};
      return [st.lu ?? st.lc, off ? null : temperatureOf(a.current_temperature), off ? null : temperatureOf(a.temperature)];
    });
  }
  return out;
}

/**
 * Rows of `chauffage/history` → per thermostat, per weekday (Monday = 0), its last occurrence
 * (today until now): `current` (measured) and `target` (setpoint applied) temperature as lines of
 * [minute, value] points (each value held until the next point), broken while the thermostat
 * reported no value.
 */
function historyDays(rows, now = new Date()) {
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const today = (now.getDay() + 6) % 7;
  const out = {};
  for (const [entity, list] of Object.entries(rows || {})) {
    const points = (Array.isArray(list) ? list : [])
      .map(([t, current, target]) => ({ t: t * 1000, current: temperatureOf(current), target: temperatureOf(target) }))
      .filter((p) => Number.isFinite(p.t))
      .sort((p, q) => p.t - q.t);
    // One day, from `start` (midnight) to `stop` (the next midnight, or now), `end` minutes long
    const lines = (key, start, stop, end) => {
      const done = [];
      let line = null;
      const add = (m, v) => {
        const last = line && line[line.length - 1];
        if (v == null) {
          if (line) done.push([...line, [Math.max(m, last[0]), last[1]]]);
          line = null;
        } else if (!line) {
          line = [[m, v]];
        } else if (v !== last[1]) {
          // Wall-clock minutes (the slots' ones) never go back, even in the repeated hour of winter time
          const at = Math.max(m, last[0]);
          if (at === last[0]) line.pop();
          if (!line.length || line[line.length - 1][1] !== v) line.push([at, v]);
        }
      };
      const before = points.filter((p) => p.t <= start.getTime()).pop();
      if (before) add(0, before[key]);
      for (const p of points) {
        if (p.t > start.getTime() && p.t < stop.getTime()) add(minutesOf(new Date(p.t)), p[key]);
      }
      if (line) {
        const last = line[line.length - 1];
        if (end > last[0]) line.push([end, last[1]]);
        done.push(line);
      }
      return done;
    };
    out[entity] = [0, 1, 2, 3, 4, 5, 6].map((d) => {
      const start = new Date(midnight);
      start.setDate(start.getDate() - ((today - d + 7) % 7));
      const next = new Date(start);
      next.setDate(next.getDate() + 1);
      const [stop, end] = d === today ? [now, minutesOf(now)] : [next, DAY_MIN];
      return { current: lines('current', start, stop, end), target: lines('target', start, stop, end) };
    });
  }
  return out;
}

// Rows already loaded + rows loaded from `since` (s), only from the start of the period (the row
// before it kept: the value at its start)
function mergeRows(old, fresh, since, start) {
  const out = {};
  for (const entity of new Set([...Object.keys(old || {}), ...Object.keys(fresh || {})])) {
    const rows = [...((old && old[entity]) || []).filter(([t]) => t < since), ...((fresh && fresh[entity]) || [])];
    const before = rows.filter(([t]) => t <= start).length;
    out[entity] = rows.slice(Math.max(0, before - 1));
  }
  return out;
}

// Home Assistant from a given release on ("2025.11.0b3" and "2025.12.0.dev…" count as their
// release); false when the version is unknown
function haAtLeast(hass, year, month) {
  const m = /^(\d+)\.(\d+)/.exec((hass && hass.config && hass.config.version) || '');
  return !!m && (Number(m[1]) > year || (Number(m[1]) === year && Number(m[2]) >= month));
}

// Compares two versions of ha-chauffage ("0.6.0", "0.6.0-beta.4"): < 0, 0 or > 0; a beta
// comes before its release
function compareVersions(a, b) {
  const parse = (v) => {
    const [release, pre] = String(v).split('-');
    return [release.split('.').map(Number), pre ? pre.split('.') : null];
  };
  const [ra, pa] = parse(a);
  const [rb, pb] = parse(b);
  for (let i = 0; i < 3; i++) if ((ra[i] || 0) !== (rb[i] || 0)) return (ra[i] || 0) - (rb[i] || 0);
  if (!pa || !pb) return (pa ? -1 : 0) - (pb ? -1 : 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if (pa[i] === undefined || pb[i] === undefined) return pa[i] === undefined ? -1 : 1;
    const na = Number(pa[i]);
    const nb = Number(pb[i]);
    const diff = Number.isNaN(na) || Number.isNaN(nb) ? pa[i].localeCompare(pb[i]) : na - nb;
    if (diff) return diff;
  }
  return 0;
}

// Name shown for a thermostat: the `name` of the card's config (text, or pieces such as the
// area and the entity, as in HA's own cards) made by HA (from 2025.10); before, a text name or
// the thermostat's own name
function thermostatName(hass, entity, name) {
  const st = hass && hass.states[entity];
  if (st && hass.formatEntityName) return hass.formatEntityName(st, name === '' ? undefined : name) || entity;
  return (typeof name === 'string' && name) || (st && st.attributes.friendly_name) || entity;
}

const integrationAvailable = (hass) => !!(hass && hass.services && hass.services.chauffage);
const filterActive = (raw) => {
  const out = {};
  const now = new Date();
  for (const [c, d] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
    if (d && parseDate(d.end) > now) out[c] = d;
  }
  return out;
};

// The subscription tried again: first after 5 s, then twice as long each time, up to a minute
const SUBSCRIBE_RETRY_MS = 5000;
const SUBSCRIBE_RETRY_MAX_MS = 60000;
const SUBSCRIBE_NO_DATA_MS = 10000;

// One subscription per page, shared by every card and more-info block
const INTEGRATION = {
  data: null,
  // true: Home Assistant has the integration's services but no loaded entry (deleted or disabled;
  // its services stay until a restart)
  missing: false,
  seq: 0,
  listeners: new Set(),
  connection: null,
  hass: null, // the latest, for the panels of a "not_loaded"
  attempt: 0, // the subscription of the moment: the answers of a former one are ignored
  subscribed: null, // its unsubscribe function, once Home Assistant has answered
  retryIn: SUBSCRIBE_RETRY_MS,
  timer: null,
  connect(hass) {
    this.hass = hass;
    // Set up again (its panel is back): subscribed again, with no page reload
    if (this.missing && hass.panels && hass.panels.chauffage && hass.panels !== this.missingPanels) this.connection = null;
    if (!hass.connection || this.connection === hass.connection) return;
    this.subscribe(hass.connection);
  },
  subscribe(connection) {
    this.connection = connection;
    this.watchReconnections(connection);
    clearTimeout(this.timer);
    this.timer = null;
    if (this.subscribed) this.subscribed.then((unsubscribe) => unsubscribe && unsubscribe()).catch(() => {});
    const attempt = ++this.attempt;
    let received = false;
    // Not replayed by Home Assistant's library after a reconnection: it tries once, often before
    // Chauffage is set up, and never again. The card subscribes again itself (watchReconnections).
    const subscribed = connection.subscribeMessage((data) => {
      if (attempt !== this.attempt) return;
      received = true;
      clearTimeout(this.timer);
      this.timer = null;
      this.retryIn = SUBSCRIBE_RETRY_MS;
      this.missing = false;
      this.data = data;
      this.seq += 1;
      this.notify();
    }, { type: 'chauffage/subscribe' }, { resubscribe: false });
    this.subscribed = subscribed.catch(() => null);
    subscribed.then(() => {
      // The integration sends its data at once: a subscription that brings nothing is made again
      if (attempt === this.attempt && !received) this.retry(SUBSCRIBE_NO_DATA_MS);
    }, (e) => {
      if (attempt !== this.attempt) return;
      const code = e && e.code;
      if (code === 'not_loaded') {
        this.missing = true;
        this.missingPanels = this.hass && this.hass.panels; // a new set holding Chauffage's panel means it is back
        this.notify();
      }
      // Not set up yet (Home Assistant is starting), or deleted: tried again, less and less often
      if (code === 'not_loaded' || code === 'unknown_command') {
        this.retry(this.retryIn);
        this.retryIn = Math.min(this.retryIn * 2, SUBSCRIBE_RETRY_MAX_MS);
        return;
      }
      console.error('ha-chauffage: cannot subscribe to the integration', e);
      this.connection = null;
    });
  },
  // Subscribes again later, while a card, a block or the panel is on the page
  retry(ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.listeners.size && this.connection) this.subscribe(this.connection);
    }, ms);
  },
  // Home Assistant restarted, or the page woke up: the connection is ready again
  watchReconnections(connection) {
    if (this.watched === connection || !connection.addEventListener) return;
    this.watched = connection;
    connection.addEventListener('ready', () => {
      if (this.connection !== connection) return;
      // The server dropped the former subscription with the former socket. Its id now belongs to
      // another message of the new socket: unsubscribing it would close someone else's.
      this.subscribed = null;
      this.retryIn = SUBSCRIBE_RETRY_MS;
      this.subscribe(connection);
    });
  },
  notify() {
    for (const listener of [...this.listeners]) listener();
  },
  listen(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
      if (!this.listeners.size && this.timer) {
        // No more tries: the next card subscribes again
        clearTimeout(this.timer);
        this.timer = null;
        this.connection = null;
      }
    };
  },
};

// The new id of a thermostat renamed from `entity` (the integration follows it), unless an
// entity has that id again
function renamedTo(hass, src, entity) {
  const to = src.renamed()[entity];
  return to && !(hass && hass.states[entity]) ? to : null;
}

// Reloads the page to finish an update. Home Assistant's service worker serves the page from its
// cache, then updates it: its caches are emptied first, or the first reload gets the former page
// again (the companion app has no hard reload).
async function reloadPage(win = window) {
  try {
    if (win.caches) await Promise.all((await win.caches.keys()).map((key) => win.caches.delete(key)));
  } catch (e) { /* reloaded all the same */ }
  win.location.reload();
}

// What a card or the panel shows instead of its content while the integration's data can't be
// used: a text, with a Reload button when reloading the page finishes an update, or "…" while
// the data is on its way. null once the data is ready.
const NOTICE_RELOAD = { text: 'reloadNeeded', reload: true };
function sourceNotice(src) {
  if (src.stale) return NOTICE_RELOAD;
  if (!src.available) return { text: 'integrationMissing' };
  if (src.outdated) return { text: 'restartNeeded' };
  if (!src.ready) return { loading: true };
  return null;
}

// The notice's HTML. Its Reload button carries data-act="reload-page": bind it with bindReload.
function noticeHtml(notice, t) {
  if (notice.loading) return '<div class="loading">…</div>';
  const button = notice.reload
    ? `<div><button class="btn primary" data-act="reload-page">${esc(t('reloadPage'))}</button></div>` : '';
  return `<div class="missing" role="status">${esc(t(notice.text))}${button}</div>`;
}

function bindReload(root, onClick) {
  const button = root.querySelector('[data-act="reload-page"]');
  if (button) button.addEventListener('click', onClick);
}

// The same hass and data give the same source: a render asks for it once per bar or chip
let lastSource = { hass: null, data: null, src: null };

function dataSource(hass) {
  if (integrationAvailable(hass)) INTEGRATION.connect(hass);
  const available = integrationAvailable(hass) && !INTEGRATION.missing;
  if (lastSource.src && lastSource.hass === hass && lastSource.data === INTEGRATION.data
    && lastSource.available === available) return lastSource.src;
  const src = makeDataSource(hass, available);
  lastSource = { hass, data: INTEGRATION.data, available, src };
  return src;
}

function makeDataSource(hass, available) {
  const raw = available ? INTEGRATION.data : null;
  // The running integration is older than the card (updated from HACS, Home Assistant not
  // restarted yet): an older version, or data in a format this card does not know
  const compared = raw && raw.version ? compareVersions(VERSION, raw.version) : 0;
  const outdated = !!raw && (compared > 0 || !(Array.isArray(raw.schedules) && raw.weeks && typeof raw.weeks === 'object'));
  // A card older than the integration: the page stayed open during an update (HA's frontend
  // reconnects without reloading it), or an older copy of the card was loaded first (#36)
  const stale = compared < 0;
  const d = outdated || stale ? null : raw;
  const schedules = d ? d.schedules : [];
  const ids = new Set(schedules.map((s) => s.id));
  // The icon chosen in Home Assistant for a schedule's switch, if any (none by default: the same
  // icon on every tab would only take room)
  const scheduleIcon = (id) => {
    const entity = d && d.schedule_entities && d.schedule_entities[id];
    return (entity && hass.entities && hass.entities[entity] && hass.entities[entity].icon) || null;
  };
  return {
    available, // false: the integration is not set up
    outdated, // true: Home Assistant must be restarted to finish an update
    stale, // true: the page must be reloaded to finish an update
    ready: !!d,
    revision: d ? d.revision : null,
    stamps: d ? { weeks: `r${d.revision}`, overrides: JSON.stringify(d.overrides),
      schedule: JSON.stringify([d.active_schedule, schedules.map((s) => scheduleIcon(s.id))]),
      rules: JSON.stringify([d.rules, d.default_schedule, d.rule_results]), thermostats: JSON.stringify(d.thermostats),
      layers: JSON.stringify([schedules.map((s) => s.layers), d.layer_weeks, d.layers_applying]),
      // The ids of what the cards open (an entity renamed in HA)
      entities: JSON.stringify([d.thermostat_entities, d.schedule_entities, d.schedule_select, d.device_id]),
      // What the user may change: the access level, and whether the user is an admin
      access: `${accessLevelOf(d)} ${isAdmin(hass)}` } : {},
    schedules: () => schedules.map((s) => s.id),
    scheduleName: (id) => (schedules.find((s) => s.id === id) || { name: id }).name,
    activeSchedule: () => (d ? d.active_schedule : null),
    // Weeks by thermostat and schedule id, with [start, preset, settings?] slots as the
    // integration stores them (#91)
    weeks: () => {
      const out = {};
      for (const [climate, bySchedule] of Object.entries(d ? d.weeks : {})) {
        out[climate] = {};
        for (const [id, week] of Object.entries(bySchedule)) {
          if (ids.has(id)) out[climate][id] = week;
        }
      }
      return out;
    },
    overrides: () => ({ ...(d ? d.overrides : {}) }),
    // A schedule's layers, top first: [{ id, name, enabled, condition }]; an integration without
    // layers has none
    layers: (id) => ((schedules.find((s) => s.id === id) || {}).layers) || [],
    setLayers: (id, layers) => hass.callWS({ type: 'chauffage/layers/set', schedule: id, layers }),
    // A thermostat's day in a layer (parseLayerDay), [] when the layer leaves it alone
    layerDay: (climate, layer, day) => {
      const week = d && d.layer_weeks && d.layer_weeks[climate] && d.layer_weeks[climate][layer];
      return week ? parseLayerDay(week[day]) : [];
    },
    // The active schedule's layers that apply now, top first
    layersApplying: () => (d && d.layers_applying) || [],
    // A paused thermostat is kept but not driven (docs/decisions.md, "Scheduled thermostats")
    paused: (climate) => !!(d && d.thermostats && d.thermostats[climate] && d.thermostats[climate].paused),
    // Why a thermostat protects itself, when the integration knows: 'window', 'auto_start_stop' or null
    cause: (climate) => (d && d.thermostats && d.thermostats[climate] && d.thermostats[climate].cause) || null,
    // The fan and the vanes the thermostat gets back from a slot or an override that sets none
    ownSettings: (climate) => (d && d.thermostats && d.thermostats[climate] && d.thermostats[climate].own_settings) || {},
    setPaused: (climate, paused) => hass.callWS({ type: 'chauffage/thermostat/set', entity_id: climate, paused }),
    // The setting Control the HVAC mode (#159): the house's (on by default), a thermostat's own
    // (true, false, or null: it follows the house), and whether Chauffage controls a thermostat's
    hvacModeControl: () => !d || d.hvac_mode_control !== false,
    ownHvacModeControl: (climate) => {
      const own = d && d.thermostats && d.thermostats[climate] && d.thermostats[climate].hvac_mode_control;
      return typeof own === 'boolean' ? own : null;
    },
    controlsHvacMode: (climate) => controlsHvac(climate, d),
    // `preview`: only the slots that would change, { changes }; `climate` null: the house
    setHvacModeControl: (value, climate, preview) => hass.callWS({ type: 'chauffage/hvac_mode_control/set', value,
      ...(climate ? { entity_id: climate } : {}), ...(preview ? { preview: true } : {}) }),
    scheduled: () => Object.keys((d && d.thermostats) || {}),
    forget: (climate) => hass.callWS({ type: 'chauffage/thermostat/forget', entity_id: climate }),
    renamed: () => (d && d.renamed) || {},
    // Saves against the revision of each thermostat sent (null: not scheduled when loaded);
    // an older integration only has the global one
    perThermostat: !!(d && d.thermostats),
    revisionOf: (climate) => (d && d.thermostats && d.thermostats[climate] ? d.thermostats[climate].revision : null),
    saveWeeks: (weeks, revision, revisions, layerWeeks) => {
      const out = {};
      for (const [climate, bySchedule] of Object.entries(weeks)) {
        out[climate] = {};
        for (const [id, week] of Object.entries(bySchedule)) {
          if (ids.has(id)) out[climate][id] = week.map((day) => day.map((s) => slotToArray(parseSlot(s))));
        }
      }
      const against = revisions ? { revisions } : (revision != null ? { revision } : {});
      const layers = layerWeeks && Object.keys(layerWeeks).length ? { layer_weeks: layerWeeks } : {};
      return hass.callWS({ type: 'chauffage/weeks/save', weeks: out, ...against, ...layers });
    },
    // `source`: 'panel' from the panel, told in the logbook; none from a card (older integrations)
    setOverride: (climate, override, source) => hass.callWS({ type: 'chauffage/override/set', entity_id: climate, override, ...(source ? { source } : {}) }),
    overrideDuration: () => (d && d.override_duration) || 120, // minutes, an option of the integration
    // How a change by hand ends (#83): 'duration' (the default), 'next_slot_within_duration' or
    // 'next_slot'
    manualOverrideEnd: () => (d && d.manual_override_end) || 'duration',
    // How an off override ends (#91): the same choices, 'next_slot' by default. An integration
    // older than the setting ends it after the override duration
    offOverrideEnd: () => (d ? d.off_override_end || 'duration' : 'next_slot'),
    // The settings of overrides, in the integration's options: { manual_override_end?, override_duration? }
    setSettings: (settings) => hass.callWS({ type: 'chauffage/settings/set', ...settings }),
    activateSchedule: (id, source) => hass.callWS({ type: 'chauffage/schedule/activate', schedule: id, ...(source ? { source } : {}) }),
    // Create, rename, move, delete schedules: [{ id, name? } | { name, copy_of? }]
    setSchedules: (list, revision) => hass.callWS({ type: 'chauffage/schedules/set', schedules: list, ...(revision != null ? { revision } : {}) }),
    presets: () => (d && d.presets) || [],
    targets: (climate) => (d && d.targets && d.targets[climate]) || {},
    scheduleIcon,
    // The entities and the device the cards open (#39): a thermostat's own ones (control,
    // override, planned_preset, override_end), a schedule's switch, the active-schedule select
    thermostatEntity: (climate, name) => (d && d.thermostat_entities && d.thermostat_entities[climate] && d.thermostat_entities[climate][name]) || null,
    scheduleEntity: (id) => (d && d.schedule_entities && d.schedule_entities[id]) || null,
    scheduleSelect: () => (d && d.schedule_select) || null,
    deviceId: () => (d && d.device_id) || null,
    // What a thermostat follows now and the next different slot: { preset, hvac_mode (off, the
    // schedule's, or null), target, next_preset, next_hvac_mode, next_start, next_slot_end }
    planned: (climate) => (d && d.planned && d.planned[climate]) || null,
    // What the user may change (#99), as the integration checks it: `plannable` the weeks and the
    // schedules (canPlan), `editable` the rest of the setup, the panel (canSetUp), `admin` the
    // access level and Home Assistant's own pages
    accessLevel: () => accessLevelOf(d),
    plannable: !!d && accessAllows(hass, d, 'plan'),
    editable: !!d && accessAllows(hass, d, 'set_up'),
    admin: isAdmin(hass),
    mapping: (climate) => (d && d.mappings && d.mappings[climate]) || {},
    usePresets: () => !d || d.use_presets !== false,
    presetTemperature: (climate, preset) => ((d && d.preset_temperatures && d.preset_temperatures[climate]) || {})[preset],
    // What a thermostat's own preset gives when it cools (an air conditioner), when known
    coolPresetTemperature: (climate, preset) => ((d && d.cool_preset_temperatures && d.cool_preset_temperatures[climate]) || {})[preset],
    usedPresets: () => {
      const used = new Set();
      for (const bySchedule of Object.values(d ? d.weeks : {})) {
        for (const week of Object.values(bySchedule)) for (const day of week) for (const [, preset] of day) used.add(preset);
      }
      return [...used];
    },
    setMapping: (climate, mapping) => hass.callWS({ type: 'chauffage/mapping/set', entity_id: climate, mapping }),
    setPresets: (presets, replacements) => hass.callWS({ type: 'chauffage/presets/set', presets, replacements }),
    // Activation rules [{ template, schedule }], the schedule when none is true (null: no change),
    // and each rule now (true, false, null: its template failed)
    rules: () => (d && d.rules) || [],
    defaultSchedule: () => (d && d.default_schedule) || null,
    ruleResults: () => (d && d.rule_results) || [],
    setRules: (rules, defaultSchedule) => hass.callWS({ type: 'chauffage/rules/set', rules, default_schedule: defaultSchedule }),
  };
}

// ---------- links to what a card mentions (#39) ----------
// A thermostat, a schedule or a setting a card names opens in Home Assistant: an entity in its
// more-info dialog (`data-more-info`), a device in its page (`data-device`, admins only: it is a
// settings page). The cards handle the clicks (openMoreInfo, openDevice).

// A text with a link in place of one of its values: the text escaped, then the link put in
const LINK_TOKEN = '\u{E000}';
function withHtml(text, html) {
  return esc(text).replace(LINK_TOKEN, html);
}

function entityLinkHtml(entity, label, title = '') {
  return `<span class="mi-link" role="link" tabindex="0" data-more-info="${esc(entity)}"${title ? ` title="${esc(title)}"` : ''}>${esc(label)}</span>`;
}

// The device of an entity, as HA's frontend knows it (its entity registry); null without one
function deviceOf(hass, entity) {
  const e = hass && hass.entities && hass.entities[entity];
  return (e && e.device_id) || null;
}

function deviceLinkHtml(hass, id, label) {
  if (!id || !isAdmin(hass)) return '';
  return `<span class="mi-link" role="link" tabindex="0" data-device="${esc(id)}">${esc(label)}</span>`;
}

// A device named by itself: "Bureau (Thermostat programmé)"
function deviceLabel(hass, id) {
  const d = id && hass && hass.devices && hass.devices[id];
  const name = d ? d.name_by_user || d.name || id : id;
  return d && d.model ? `${name} (${d.model})` : name;
}

// A link to a device, named by the device itself (admins)
function deviceNamedLinkHtml(hass, id) {
  return deviceLinkHtml(hass, id, deviceLabel(hass, id));
}

// A row of the panel's lists, as the rows of the integration's page: an icon, a name and a line
// under it, a chevron, then its actions after a divider. The whole row is one link, except its
// actions
function thRow(rowAttrs, linkAttrs, icon, title, sub, actions) {
  return `<div ${rowAttrs} role="link" tabindex="0" ${linkAttrs}>
    <div class="th-main">
      <ha-icon class="th-icon" icon="${esc(icon)}"></ha-icon>
      <div class="th-text"><div class="th-title">${title}</div>${sub}</div>
      <ha-icon class="th-chevron" icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
    </div>
    ${actions ? `<span class="th-divider"></span><div class="th-actions">${actions}</div>` : ''}
  </div>`;
}

// A click on the actions at the end of a row of the panel's lists: not a click on the row's link
const inRowActions = (e) => !!e.target.closest('.th-actions');

// A thermostat's devices: its own, then the scheduled thermostat's (Chauffage), once each
function thermostatDevices(hass, src, climate) {
  return [deviceOf(hass, climate), deviceOf(hass, src.thermostatEntity(climate, 'control'))]
    .filter((id, i, list) => id && list.indexOf(id) === i);
}

// A link of the block opens a page: closes Home Assistant's more-info dialog first, then opens
// the page. The dialog lives in the address (?more-info-entity-id=) and closes by going back in
// the history: the page opens once that is done, else going back would undo it. Returns a function
// that cancels the page not opened yet.
function leaveMoreInfo(el, open) {
  const ha = document.querySelector('home-assistant');
  const dialog = ha && ha.shadowRoot && ha.shadowRoot.querySelector('ha-more-info-dialog');
  const inAddress = () => window.location.search.includes('more-info-entity-id');
  if (!inAddress()) {
    openMoreInfo(el, null);
    open();
    return () => {};
  }
  if (dialog && typeof dialog.closeDialog === 'function') dialog.closeDialog();
  else openMoreInfo(el, null);
  // Home Assistant may leave the address without telling the window: the address is checked often
  const start = Date.now();
  let timer;
  const wait = () => {
    timer = !inAddress() || Date.now() - start > 1500 ? open() : setTimeout(wait, 30);
  };
  wait();
  return () => clearTimeout(timer);
}

// Runs `then` once the history entry is taken back (`gone()` holds after a popstate), at the
// latest after 1.5 s. Returns a function that cancels the wait.
function afterHistoryBack(gone, then) {
  if (gone()) {
    then();
    return () => {};
  }
  const stop = () => {
    window.removeEventListener('popstate', check);
    clearTimeout(timer);
  };
  const done = () => {
    stop();
    then();
  };
  const check = () => {
    if (gone()) done();
  };
  window.addEventListener('popstate', check);
  const timer = setTimeout(done, 1500);
  return stop;
}

// view: 'settings' opens the entity's settings (its name, its icon), as Home Assistant's own pages do
function openMoreInfo(el, entityId, view) {
  const detail = view ? { entityId, view } : { entityId };
  el.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail }));
}

// Like HA's navigate(): the frontend follows the address
function navigate(path) {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
}

function openDevice(id) {
  navigate(`/config/devices/device/${id}`);
}

// The Chauffage panel (frontend.py): a page, for example `presets`, or the overview
// The address of a page of the Chauffage panel ("" for the panel itself)
const panelPath = (page) => (page ? `/chauffage/${page}` : '/chauffage');
// A thermostat's page, scrolled to its week in a schedule (see ChauffagePanel._scrollToWeek)
const weeksPath = (climate, week) => panelPath(`thermostats/${climate}${week ? `?week=${encodeURIComponent(week)}` : ''}`);

function openPanel(page) {
  navigate(panelPath(page));
}

// The Chauffage panel's name: from its config, which keeps it out of the sidebar too (#104),
// else its title in the sidebar (an older integration)
function panelTitle(hass) {
  const panel = hass && hass.panels && hass.panels.chauffage;
  return panelName(panel);
}
function panelName(panel) {
  return (panel && ((panel.config && panel.config.title) || panel.title)) || 'Chauffage';
}
// Where the dashboards show each thermostat, in a Chauffage card:
// { climate: [{ dashboard, view, path, programme }] }, `programme` when a schedule card of the view
// shows it, where its weeks are edited (#99).
// The placements, read once per connection (a page load): the card's list and the panel share them
const PLACEMENTS = new WeakMap();
function placements(hass) {
  const key = hass.connection || hass;
  if (!PLACEMENTS.has(key)) PLACEMENTS.set(key, cardPlacements(hass).catch(() => ({})));
  return PLACEMENTS.get(key);
}

// "Shown in dashboard › view, …", each a link; "…" while the dashboards are read (null)
function placesHtml(t, places) {
  if (!places) return `${esc(t('inCards'))} …`;
  if (!places.length) return esc(t('inNoCard'));
  return `${esc(t('inCards'))} ${places.map((p) => `<span class="mi-link" role="link" tabindex="0" data-navigate="${esc(p.path)}">${esc(`${p.dashboard} › ${p.view}`)}</span>`).join(', ')}`;
}

async function cardPlacements(hass) {
  const out = {};
  const add = (climate, place, programme) => {
    const list = out[climate] || (out[climate] = []);
    const same = list.find((p) => p.path === place.path);
    if (same) same.programme = same.programme || programme;
    else list.push({ ...place, programme });
  };
  // Every Chauffage card in a part of a config, nested in stacks, sections or conditions
  const walk = (node, place) => {
    if (Array.isArray(node)) return node.forEach((n) => walk(n, place));
    if (!node || typeof node !== 'object') return;
    if (node.type === 'custom:chauffage-programme-card') {
      for (const t of node.thermostats || []) add(typeof t === 'string' ? t : t.entity, place, true);
    } else if (node.type === 'custom:chauffage-thermostat-card' && node.entity) {
      add(node.entity, place, false);
    }
    Object.values(node).forEach((v) => walk(v, place));
  };
  const dashboards = (await hass.callWS({ type: 'lovelace/dashboards/list' }).catch(() => null)) || [];
  const all = [{ url_path: null, title: hass.localize ? hass.localize('panel.states') : 'Overview' }, ...dashboards];
  await Promise.all(all.map(async (d) => {
    // A dashboard generated by Home Assistant has no config, so no card of ours
    const config = await hass.callWS({ type: 'lovelace/config', url_path: d.url_path }).catch(() => null);
    if (!config || !Array.isArray(config.views)) return;
    config.views.forEach((v, i) => walk(v, {
      dashboard: d.title || d.url_path,
      view: v.title || String(i + 1),
      path: `/${d.url_path || 'lovelace'}/${v.path || i}`,
    }));
  }));
  return out;
}

// Presets [{ id, name, color, temperature, cool_temperature?, cool_color? }]: its temperature
// when heating (null: none) and when cooling (absent: none)
function presetsOf(src, loc) {
  return src.presets().map((l) => ({ id: l.id, color: l.color || '#9e9e9e', name: l.name || loc.preset(l.id), temperature: l.temperature,
    ...(l.cool_temperature != null ? { cool_temperature: l.cool_temperature } : {}),
    ...(l.cool_color ? { cool_color: l.cool_color } : {}) }));
}
const presetOf = (presets, id, loc) => presets.find((p) => p.id === id) || { id, color: '#9e9e9e', name: loc.preset(id) };
// From the coldest to the warmest
const presetWarmth = (p) => p.temperature ?? p.cool_temperature ?? 19;
const sortedPresets = (src, loc) => presetsOf(src, loc).sort((a, b) => presetWarmth(a) - presetWarmth(b));

// A chip of an HVAC mode without a preset, in the single row of a thermostat with one "on" HVAC
// mode (#91): Off, first, on a thermostat that lists it; another one only when it is set on a
// thermostat that does not list it: it stays, marked
function modeChipHtml(hass, climate, loc, mode, act, on) {
  if (!controlsHvac(climate)) return ''; // #159: Chauffage does not choose its HVAC mode
  const { modes } = hvacModesOf(hass, climate);
  const listed = !!modes && modes.includes(mode);
  if (!listed && !on) return '';
  const name = modeName(loc, mode);
  const label = modes && !listed ? loc.t('unsupported', { value: name }) : name;
  const style = mode === 'off' || mode === 'fan_only' ? '' : ` style="${hvacStyle(mode)}"`;
  return `<button data-act="${act}" data-mode="${mode}" class="${mode === 'off' ? 'off-chip' : 'fan-chip'}${on ? ' on' : ''}${modes && !listed ? ' unsupported' : ''}"${style} aria-pressed="${on ? 'true' : 'false'}">${hvacIcon(mode)}${esc(label)}</button>`;
}
const offChipHtml = (hass, climate, loc, act, on) => modeChipHtml(hass, climate, loc, 'off', act, on);
// The first row of a slot or of an override (#91): what the device does. One button per HVAC
// mode the thermostat lists, in a fixed order, with Home Assistant's icon; the chosen one in
// Home Assistant's color. A chosen one the thermostat does not list stays, marked. `disabled`:
// the HVAC modes no preset has a value for
function modeRowHtml(hass, climate, loc, chosen, act, disabled = [], asDefault = false) {
  const listed = rowModesOf(hass, climate);
  const modes = HVAC_ORDER.filter((m) => listed.includes(m) || m === chosen);
  const buttons = modes.map((m) => {
    // `asDefault`: nothing is chosen yet (a new override). The HVAC mode it would take has a
    // neutral outline, without the color of a chosen HVAC mode: it does not read as active
    const on = m === chosen && !asDefault;
    const preselected = m === chosen && asDefault;
    const name = modeName(loc, m);
    const missing = !listed.includes(m);
    const off = disabled.includes(m) && !on;
    return `<button class="mode${on ? ' on' : ''}${preselected ? ' default' : ''}${missing ? ' unsupported' : ''}" data-act="${m === 'off' ? act.replace('-mode', '-off') : act}" data-mode="${m}" aria-pressed="${on ? 'true' : 'false'}"${on ? ` style="--mode-color:${modeColor(m)}"` : ''}${off ? ` disabled title="${esc(loc.t('noPresetInMode'))}"` : ''}>${hvacIcon(m)}<span>${esc(missing ? loc.t('unsupported', { value: name }) : name)}</span></button>`;
  }).join('');
  // Five or six HVAC modes: rows of three, instead of three, two, then one
  return `<div class="mode-row${[5, 6].includes(modes.length) ? ' cols3' : ''}" role="group" aria-label="${esc(loc.t('slotHvac'))}">${buttons}</div>`;
}

// The step of a thermostat's setpoint (its target_temp_step, else half a degree), and a
// temperature it accepts: on its step, within its limits (engine.fit_temperature)
function stepOf(hass, climate) {
  const st = stateOf(hass, climate);
  const step = st ? Number(st.attributes.target_temp_step) : NaN;
  return Number.isFinite(step) && step > 0 ? step : 0.5;
}
function fitTemperature(hass, climate, value) {
  const st = stateOf(hass, climate);
  const step = stepOf(hass, climate);
  let out = Math.round(Math.round(value / step) * step * 100) / 100;
  const limit = (key) => (st && Number.isFinite(Number(st.attributes[key])) && st.attributes[key] != null ? Number(st.attributes[key]) : null);
  if (limit('min_temp') != null) out = Math.max(out, limit('min_temp'));
  if (limit('max_temp') != null) out = Math.min(out, limit('max_temp'));
  return out;
}
// A temperature field with its − and its +, in the user's number format (the cell popover of
// the presets tab, the temperature of an override). `field`: the attributes of its input;
// `act`: what its buttons do; `step`: how far a tap moves it
function stepperHtml(loc, field, value, act, step, label) {
  const button = (dir, sign) => `<button type="button" class="btn icon" data-act="${act}" data-dir="${dir}" data-delta="${dir * step}" aria-label="${sign}">${sign}</button>`;
  return `<div class="pv-temp">${button(-1, '−')}
        <input type="text" inputmode="decimal" ${field} aria-label="${esc(label)}" value="${value != null ? esc(loc.number(value)) : ''}"> ${esc(loc.unit)}
        ${button(1, '+')}</div>`;
}
// The value of an override, in the card's popover and the more-info block (#91). On a thermostat
// with more than one "on" HVAC mode, two rows: the HVAC mode, then the presets that have a value
// for it (what each means on this thermostat, as the integration says: `targets`). Off, fan
// only, dry and auto have no preset. A heater has one row: Off, then the presets. Then a
// temperature (the thermostat's setpoint while the override is a preset); in heat/cool, the
// range instead. The preset picked is highlighted (one at the same temperature is not); without
// one, the preset whose climate preset the thermostat is on. Returns { presets, temperature }
// HTML.
function overrideValueHtml(d, src, climate, attrs, loc, hass) {
  const targets = src.targets(climate);
  const target = (d && d.target) || {};
  const off = isOffOverride(d);
  // On an air conditioner, the override heats or cools: its own HVAC mode, else the planned one
  const mode = overrideHvacOn(d, hass, src, climate);
  // Fan only, dry or auto: an override that sets it and no setpoint
  const idle = !off && NO_PRESET_MODES.includes(target.hvac_mode) && !('temperature' in target) && !('preset_mode' in target) ? target.hvac_mode : null;
  const picked = d && d.preset && targets[d.preset] ? d.preset : null; // not a preset deleted since
  // The presets in their cool color while the override cools (a heater's: while it does). Not
  // without control of its HVAC mode (#159): its slots never cool, so no cool color means anything
  const state = stateOf(hass, climate);
  const cools = mode ? mode === 'cool' : overrideHvac(d) === 'cool' || (!overrideHvac(d) && !!state && state.state === 'cool');
  const coolColored = cools && controlsHvac(climate);
  const rows = hasModeRow(hass, climate);
  // Without control of its HVAC mode (#159), the HVAC mode the thermostat shows picks the presets
  const shown = !controlsHvac(climate) && state && setpointModesOf(hass, climate).includes(state.state) ? state.state : null;
  const inMode = mode || shown || defaultSetpointMode(hass, climate);
  const none = off || !!idle;
  // Without an HVAC mode of its own (a valve that lists heat and auto): the one it runs in
  const running = state && rowModesOf(hass, climate).includes(state.state) ? state.state : defaultSetpointMode(hass, climate);
  const presets = rows && none ? '' : sortedPresets(src, loc)
    .filter((l) => targets[l.id] && (picked === l.id || presetModes(targets[l.id]).includes(inMode))).map((l) => {
      const value = targets[l.id];
      const on = !!d && !none && (picked ? picked === l.id
        : targetKind(target) === 'preset' && targetKind(value) === 'preset' && target.preset_mode != null && target.preset_mode === value.preset_mode);
      return `<button data-act="override-preset" data-preset="${esc(l.id)}" class="${on ? 'on' : ''}" style="${chipStyle(l, coolColored ? 'cool' : mode)}">${esc(l.name)}</button>`;
    }).join('');
  // The override's own temperature: the preset's, heating or cooling, when it is known (not an open
  // window's frost setpoint, #112), or the temperature typed. A preset that cools without a value
  // when cooling leaves the setpoint alone: a note says so
  const own = picked ? (cools ? coolPresetTemperatureOf(src, climate, target) : presetTemperatureOf(src, climate, target))
    : d && targetKind(target) === 'temperature' ? target.temperature : null;
  // Without one, the field shows the setpoint of the thermostat, and follows it (_updateLive)
  const live = own == null;
  const value = live ? attrs.temperature : own;
  const note = picked && cools && !none && !('cool_temperature' in target) && !('cool_preset_mode' in target)
    ? loc.t(isReversible(hass, climate) ? 'slotSetpointUnchanged' : 'slotSetpointKept') : '';
  // A text field with its − and its +, in the user's number format, read with either decimal
  // separator: the same field as in the presets tab
  let temperature = `<span class="temp-label">${esc(loc.t('presetTemperature'))}</span>${stepperHtml(loc, `data-override-temperature${live ? ' data-live' : ''}`, value, 'override-step', stepOf(hass, climate), loc.t('presetTemperature'))}${note ? ` <span class="muted override-note">${esc(note)}</span>` : ''}`;
  // Heat/cool takes a range: the one of the preset, or the one set by hand
  if (mode === 'heat_cool' && !none) {
    temperature = 'target_temp_low' in target
      ? setpointLineHtml(loc.t('slotSetpoint', { value: rangeText(target.target_temp_low, target.target_temp_high, loc) }), loc) : '';
  }
  const disabled = SETPOINT_MODES.filter((m) => !Object.values(targets).some((v) => presetModes(v).includes(m)));
  const chosen = off ? 'off' : idle || mode || running;
  const first = rows ? modeRowHtml(hass, climate, loc, chosen, 'override-mode', disabled, !d)
    : '';
  const chips = rows ? '' : `${offChipHtml(hass, climate, loc, 'override-off', off)}${idle ? modeChipHtml(hass, climate, loc, idle, 'override-mode', true) : ''}`;
  // Off, fan only, dry and auto take no temperature
  return { modes: first, presets: rows && !presets ? '' : `<div class="presets">${chips}${presets}</div>`, temperature: none ? '' : temperature };
}

// Whether a slot will run in cool on a thermostat (#91): the slot says cool and the thermostat
// lists it; or the slot does not say, and the thermostat cools now
function slotCools(hass, climate, seg) {
  const mode = slotModeOn(hass, climate, seg);
  if (mode) return mode === 'cool';
  const st = stateOf(hass, climate);
  return !!st && st.state === 'cool';
}

// The setpoint a slot will apply, with its number: "Setpoint: 20 °C (its Comfort preset)". With
// the integration's rule: the preset's value for the slot's HVAC mode. When cooling without one,
// "Setpoint unchanged": a heating temperature is never sent in cool, on a thermostat that only
// cools either. In heat/cool, the range: "20–25 °C".
// `temperatureOf`: the temperature a device preset gives when heating; `coolTemperatureOf`:
// when cooling
function slotSetpointText(hass, climate, seg, target, loc, { temperatureOf = () => null, coolTemperatureOf = () => null } = {}) {
  const t = loc.t;
  if (hasNoPreset(seg) || !target) return '';
  const degrees = (value) => `${loc.number(value)} ${loc.unit}`;
  const own = (preset, temperature) => {
    const name = ownPresetName(hass, climate, preset, loc);
    // Without a number, nothing to say: the chip already names the preset
    return temperature != null ? t('slotSetpoint', { value: t('slotSetpointOwn', { temperature: degrees(temperature), preset: name }) }) : '';
  };
  if (slotModeOn(hass, climate, seg) === 'heat_cool') {
    if (!('target_temp_low' in target)) return t('slotSetpointKept');
    return t('slotSetpoint', { value: rangeText(target.target_temp_low, target.target_temp_high, loc) });
  }
  if (slotCools(hass, climate, seg)) {
    if ('cool_temperature' in target) return t('slotSetpoint', { value: degrees(target.cool_temperature) });
    if ('cool_preset_mode' in target) return own(target.cool_preset_mode, coolTemperatureOf(target));
    return t(isReversible(hass, climate) ? 'slotSetpointUnchanged' : 'slotSetpointKept');
  }
  if ('temperature' in target) return t('slotSetpoint', { value: degrees(target.temperature) });
  if (!('preset_mode' in target)) return '';
  return own(target.preset_mode, temperatureOf(target));
}

// The line that says a setpoint, the same in every block: "Setpoint: 20 °C". `path`: the
// presets tab, for who may set the presets: a button after the words
function setpointLineHtml(text, loc, path = null) {
  if (!text && !path) return '';
  const edit = path ? `<span class="setpoint-edit" role="link" tabindex="0" data-navigate="${esc(path)}" title="${esc(loc.t('setPresets'))}"><ha-icon icon="mdi:tune-variant"></ha-icon><span>${esc(loc.t('setpointEdit'))}</span></span>` : '';
  return `<div class="setpoint-line">${text ? `<span class="slot-setpoint">${esc(text)}</span>` : ''}${edit}</div>`;
}

// A slot's name on a thermostat that lists more than one "on" HVAC mode: "Heat · Eco"
function slotNameOn(hass, climate, seg, presets, loc) {
  const name = slotName(seg, presets, loc);
  const mode = hasNoPreset(seg) || !hasModeRow(hass, climate) ? null : slotModeOn(hass, climate, seg);
  return mode ? `${modeName(loc, mode)} · ${name}` : name;
}

// Temperature a preset gives a thermostat: its own for a temperature; for a preset, the one the
// integration computes (published by Versatile Thermostat, else learned), the same it compares
// a manual setpoint with
function presetTemperatureOf(src, climate, target) {
  if ('temperature' in target) return target.temperature;
  const temperature = 'preset_mode' in target ? src.presetTemperature(climate, target.preset_mode) : null;
  return typeof temperature === 'number' ? temperature : null;
}
// Temperature a preset gives a thermostat when it cools: its cooling temperature, else what its
// own preset gives when cooling, when the integration knows it; null otherwise
function coolPresetTemperatureOf(src, climate, target) {
  if ('cool_temperature' in target) return target.cool_temperature;
  const temperature = 'cool_preset_mode' in target ? src.coolPresetTemperature(climate, target.cool_preset_mode) : null;
  return typeof temperature === 'number' ? temperature : null;
}

// The temperature a target gives in an HVAC mode, as text: "25°", "20–25°", '' when not known
function targetDegrees(src, climate, target, mode, loc) {
  const degrees = (value) => (typeof value === 'number' ? `${loc.number(value)}°` : '');
  if (mode === 'heat_cool') return 'target_temp_low' in target ? rangeText(target.target_temp_low, target.target_temp_high, loc, '°') : '';
  if (mode === 'cool') return degrees(coolPresetTemperatureOf(src, climate, target));
  return degrees(presetTemperatureOf(src, climate, target));
}

// The HVAC mode an override is named with, on a thermostat that lists more than one "on" HVAC
// mode: the one its setpoint is for. Null on a heater, and for off, fan only, dry and auto,
// which say themselves
function overrideNamedMode(d, src, climate, hass) {
  const target = (d && d.target) || {};
  const sets = !!d.preset || ['temperature', 'preset_mode', 'target_temp_low'].some((key) => key in target);
  if (!sets || isOffOverride(d) || !hasModeRow(hass, climate)) return null;
  return overrideHvacOn(d, hass, src, climate);
}

// An override in a few words (#91): "Cool · Comfort 25°", "22 °C", "Off", "Dry". On a
// thermostat that lists more than one "on" HVAC mode, the HVAC mode comes first. `short`:
// without the temperature of a preset
function overrideSummary(d, src, climate, loc, hass, short = false) {
  const presets = presetsOf(src, loc);
  const label = overrideLabel(d, loc, presets);
  const target = d.target || {};
  const mode = overrideNamedMode(d, src, climate, hass);
  const picked = d.preset && presets.some((p) => p.id === d.preset);
  const cools = mode ? mode : (hass.states[climate] || {}).state === 'cool' && !('temperature' in target) ? 'cool' : 'heat';
  const degrees = picked && !short && target.hvac_mode !== 'off' ? targetDegrees(src, climate, target, cools, loc) : '';
  return `${mode ? `${modeName(loc, mode)} · ` : ''}${label}${degrees ? ` ${degrees}` : ''}`;
}

// Until when an override lasts, and what the schedule plans then: "until 23:00, then Heat · Eco"
function overrideUntilText(d, src, climate, loc, hass) {
  const end = parseDate(d.end);
  const time = loc.time(minutesOf(end));
  const when = end.toDateString() === new Date().toDateString() ? time : `${time} (${dayText(end, loc)})`;
  const slot = slotAt(activeWeek(src, climate), end);
  const next = slot ? slotNameOn(hass, climate, slot, presetsOf(src, loc), loc) : '';
  return `${loc.t('until')} ${when}${next ? `, ${loc.t('thenNext', { next })}` : ''}`;
}

// A slot's name: its HVAC mode for a slot without a preset ("Off", "Fan only", "Dry"), else its
// preset's
const slotName = (seg, presets, loc) => (hasNoPreset(seg) ? modeName(loc, slotMode(seg)) : presetOf(presets, seg.preset, loc).name);

// "then Eco (schedule)": what the thermostat goes back to at the override's end
function thenText(src, climate, d, loc, hass) {
  const slot = slotAt(activeWeek(src, climate), parseDate(d.end));
  if (!slot) return '';
  return loc.t('thenSchedule', { preset: slotNameOn(hass, climate, slot, presetsOf(src, loc), loc) });
}

// The day of an instant to come, in a sentence: its day name ("monday") within the 6 days to come,
// else its date ("19 octobre"). 7 days away, the day name would read as today.
function dayText(at, loc) {
  const now = new Date();
  const days = Math.round((new Date(at.getFullYear(), at.getMonth(), at.getDate())
    - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  return days >= 7 ? loc.date(at) : loc.days[(at.getDay() + 6) % 7].toLowerCase();
}
// An instant to come: its time today ("17:30"), else its day too ("monday 06:30")
function whenText(at, loc) {
  const time = loc.time(minutesOf(at));
  return at.toDateString() === new Date().toDateString() ? time : `${dayText(at, loc)} ${time}`;
}

// The end of an override, in words, under its time field: "today, at the next slot · 45 min left
// · then Eco". The reason of a change by hand (#83) is part of its end; with Set up it opens the
// settings dialog on top of the view (openSettings), where the user chooses it.
function overrideEndHtml(src, climate, d, loc, hass) {
  const t = loc.t;
  const endsAt = parseDate(d.end);
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const day = endsAt.toDateString() === now.toDateString() ? t('today')
    : endsAt.toDateString() === tomorrow.toDateString() ? t('tomorrow') : dayText(endsAt, loc);
  const remaining = Math.max(0, Math.round((endsAt - now) / 60000));
  const reason = endReasonText(d, loc);
  const why = reason && src.editable
    ? `<span class="mi-link" role="link" tabindex="0" data-open-settings title="${esc(t('endsChoose'))}">${esc(reason)} <span aria-hidden="true">⚙</span></span>`
    : esc(reason);
  const then = thenText(src, climate, d, loc, hass);
  return `${esc(day)}${reason ? `, ${why}` : ''} · ${esc(t('remaining', { duration: remainingText(remaining, loc) }))}${then ? ` · ${esc(then)}` : ''}`;
}

// A time left: "1 h 30", "45 min"; past a day, the whole days then the whole hours left ("1 d 11 h",
// "7 d"), for a change kept a week (#83). Never rounded up: 1 d 12 h is not 2 d.
function remainingText(min, loc) {
  if (min < DAY_MIN) return durationText(min, loc);
  const d = Math.floor(min / DAY_MIN);
  const h = Math.floor((min % DAY_MIN) / 60);
  return h ? loc.t('durationDaysHours', { d, h }) : loc.t('durationDays', { d });
}

// The button that sets an override's end to the next slot (#83): "Until 17:30 (next slot)", with the
// day when it is not today. The integration computes the next slot, in Home Assistant's time zone,
// as for a change by hand made now; the button keeps the instant (data-at) and sends exactly it.
// None without a next slot (or from an older integration), or when the override already ends then
// (compared to the minute: the integration writes its end in its own offset)
function nextSlotButton(src, climate, d, loc) {
  const iso = (src.planned(climate) || {}).next_slot_end;
  const at = iso ? parseDate(iso) : null;
  if (!at || d.ends_at === 'next_slot' || Math.floor(at / 60000) === Math.floor(parseDate(d.end) / 60000)) return '';
  return `<button class="btn" data-act="override-next-slot" data-at="${esc(iso)}">${esc(loc.t('untilNextSlot', { time: whenText(at, loc) }))}</button>`;
}

// The button that sets an off override's end to tomorrow's first slot that changes the
// thermostat's state (#91): "Until tomorrow 06:30". The integration computes the instant
// (`next_day_slot_end`). None on an "on" override, without such a slot, or when the override
// already ends then
function tomorrowButton(src, climate, d, loc) {
  if (!isOffOverride(d)) return '';
  const planned = src.planned(climate) || {};
  const iso = planned.next_day_slot_end;
  const at = iso ? parseDate(iso) : null;
  const minute = (date) => Math.floor(date / 60000);
  // The next morning: hidden when it is the next slot's instant (one button then), or when the
  // override already ends then; named by its day when it is not tomorrow (a flat Sunday)
  if (!at || minute(at) === minute(parseDate(d.end))) return '';
  if (planned.next_slot_end && minute(at) === minute(parseDate(planned.next_slot_end))) return '';
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const time = loc.time(minutesOf(at));
  const label = at.toDateString() === tomorrow.toDateString() ? loc.t('untilTomorrow', { time }) : loc.t('untilDay', { day: dayText(at, loc), time });
  return `<button class="btn" data-act="override-tomorrow" data-at="${esc(iso)}">${esc(label)}</button>`;
}
// The override `d` ended at the instant on the button, no longer "at the next slot"
const endedAt = (d, at) => { const { ends_at: _, ...rest } = d; return { ...rest, end: at }; };

// What the schedule does now, until when, and what comes next: "Eco until 17:30, then Comfort"
// (`plan` computed by the integration, like the schedule sensor: the next different preset, maybe
// on another day); '' without one. On an air conditioner: "Cool · Comfort until 23:00, then
// Heat · Eco"
function planText(plan, presetName, loc, named = false) {
  // A slot without a preset reads as its HVAC mode: "Off", "Fan only", "Dry" (#91). `named`: on
  // a thermostat that lists more than one "on" HVAC mode, a slot on a preset says it too
  const name = (mode, preset) => (NO_PRESET_MODES.includes(mode) ? modeName(loc, mode)
    : preset ? `${named && SETPOINT_MODES.includes(mode) ? `${modeName(loc, mode)} · ` : ''}${presetName(preset)}` : '');
  const current = plan ? name(plan.hvac_mode, plan.preset) : '';
  if (!current) return '';
  const start = plan.next_start ? parseDate(plan.next_start) : null;
  if (!start) return loc.t('allWeek', { current });
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const day = start.toDateString() === tomorrow.toDateString() ? loc.t('tomorrow') : dayText(start, loc);
  const next = name(plan.next_hvac_mode, plan.next_preset);
  const values = { current, time: loc.time(minutesOf(start)), next };
  return start.toDateString() === new Date().toDateString() ? loc.t('untilThen', values) : loc.t('untilDayThen', { ...values, day });
}

const OVERRIDE_TEMPERATURE = 'input[data-override-temperature]';

// Draws a card's content into its <ha-card>, kept from one redraw to the next: a new one (a Lit
// component, rendered asynchronously) has no height until it renders, so the page got shorter for
// a moment and scrolled back to the top
function fillCard(root, style, html, cls = '') {
  let card = root.querySelector('ha-card');
  if (!card) {
    root.innerHTML = `<style>${style}</style><ha-card></ha-card>`;
    card = root.querySelector('ha-card');
  }
  card.className = cls;
  card.innerHTML = html;
  return card;
}

// The field focused in a shadow root if it matches `selector`, else null
function focusedField(root, selector) {
  const el = root.activeElement;
  return el && el.matches && el.matches(selector) ? el : null;
}

// A field being typed in, again after a redraw: its text (if any) and the focus, again once
// ha-card (a Lit component rendered asynchronously) shows its content; before that, the field
// cannot take the focus
function restoreTyped(root, selector, value) {
  const input = root.querySelector(selector);
  if (!input) return;
  if (value != null) input.value = value;
  input.focus();
  const card = root.querySelector('ha-card');
  if (card && card.updateComplete instanceof Promise) {
    card.updateComplete.then(() => { if (input.isConnected) input.focus(); });
  }
}

// A new override from now, for the override duration (an option of the integration)
function newOverride(src, target) {
  const start = new Date();
  return { target, start: start.toISOString(), end: new Date(start.getTime() + src.overrideDuration() * 60000).toISOString() };
}

// The end a new override will have, said before the first tap: "until 12:00 (2 h)"
function newOverrideEndText(src, climate, hass, loc) {
  // The end of the HVAC mode the override would take, and the end of Off when it differs: the
  // setting *Turned off* ends it at the next slot by default
  const d = newOverride(src, {});
  const minutes = Math.round((parseDate(d.end) - parseDate(d.start)) / 60000);
  const end = `${minutes < DAY_MIN ? roundDurationText(minutes, loc) : remainingText(minutes, loc)} (${loc.t('until')} ${whenText(parseDate(d.end), loc)})`;
  const off = offEndText(null, src, climate, hass, loc, d.end);
  return off ? `${end} · ${off}` : end;
}
// What Off tapped would end at, "Off: until 17:30", when Off would end at another time than
// `end`; '' when the thermostat cannot be turned off, when it is off already, when Off would
// resume the schedule (an off slot), or when the card offers no Off (#159)
function offEndText(d, src, climate, hass, loc, end) {
  const { modes } = hvacModesOf(hass, climate);
  if ((modes && !modes.includes('off')) || isOffOverride(d) || !controlsHvac(climate)) return '';
  const off = overrideOff(d, src, climate, hass);
  // Compared to the minute: the two ends are computed a few milliseconds apart
  if (!off || off === RESUME || Math.round(parseDate(off.end) / 60000) === Math.round(parseDate(end) / 60000)) return '';
  // On an override, the button of the next slot says its time just below: said in words
  if (d && off.ends_at === 'next_slot') return loc.t('offUntilNextSlot', { off: modeName(loc, 'off') });
  return loc.t('offUntil', { off: modeName(loc, 'off'), when: whenText(parseDate(off.end), loc) });
}

// What changes an override, in the card's popover and in the more-info block (#91), in this
// order: the HVAC mode, a preset or a temperature, then one block for its end. For a
// new override (no `d`): the end it will have, said before the first tap. `line` and
// `actions`: the classes of a line and of a row of buttons there; `endLoc`: the names the end
// is said with
function overrideBodyHtml(d, src, climate, hass, loc, { step, line, actions, endLoc = loc }) {
  const value = overrideValueHtml(d, src, climate, (stateOf(hass, climate) || {}).attributes || {}, loc, hass);
  const temperature = value.temperature ? `<div class="${line}">${value.temperature}</div>` : '';
  if (!d) return `${value.modes}${value.presets}${temperature}<div class="end-new muted">${esc(newOverrideEndText(src, climate, hass, loc))}</div>`;
  // The end Off would give it, under the button Off: the row of HVAC modes, else the row of
  // presets that starts with Off
  const offText = offEndText(d, src, climate, hass, loc, d.end);
  const offEnd = offText ? `<div class="off-end muted">${esc(offText)}</div>` : '';
  const values = value.modes ? `${value.modes}${offEnd}${value.presets}${temperature}` : `${value.presets}${offEnd}${temperature}`;
  const add = (m, label) => `<button class="btn" data-act="override-add" data-min="${m}">${label}</button>`;
  return `${values}
    <div class="end-block">
      <div class="${line}">
        <label>${esc(loc.t('until'))} ${timeField(`data-override-end="${esc(climate)}" data-ends-at="${esc(d.end)}"`, minutesOf(parseDate(d.end)), loc, step)}</label>
        <span class="muted">${overrideEndHtml(src, climate, d, endLoc, hass)}</span>
      </div>
      <div class="${actions}">
        ${add(-30, '−30 min')}${add(30, '+30 min')}${add(60, '+1 h')}${add(120, '+2 h')}
        ${nextSlotButton(src, climate, d, loc)}
        ${tomorrowButton(src, climate, d, loc)}
      </div>
    </div>`;
}

// What a tap in that block makes of the override `d` (none yet without one): an override to
// send, RESUME, or undefined when there is nothing to change. A preset or an HVAC mode sets an
// override; what the schedule plans resumes it
function nextOverride(act, ds, d, src, climate, hass) {
  if (act === 'override-preset') return overrideWithPreset(d, src, climate, ds.preset, hass) || undefined;
  if (act === 'override-off' || act === 'override-mode') {
    const changed = overrideWithMode(d, src, climate, act === 'override-off' ? 'off' : ds.mode, hass);
    return changed && changed !== d ? changed : undefined;
  }
  if (!d) return undefined;
  if (act === 'override-del') return RESUME;
  // The instant on the button: the one its label shows
  if (act === 'override-next-slot') return { ...d, end: ds.at, ends_at: 'next_slot' };
  return act === 'override-tomorrow' ? endedAt(d, ds.at) : undefined;
}

// The − and the + of an override's temperature: its field moves by a step, from the thermostat's
// setpoint when it is empty, and says it changed, as when a temperature is typed
function stepOverrideTemperature(button, hass, climate, loc) {
  const field = button.closest('.pv-temp').querySelector('input');
  const typed = parseDecimal(field.value);
  const from = Number.isFinite(typed) ? typed : Number(((stateOf(hass, climate) || {}).attributes || {}).temperature ?? 20);
  field.value = loc.number(fitTemperature(hass, climate, from + Number(button.dataset.delta)));
  field.dispatchEvent(new Event('change', { bubbles: true }));
}

// The saved week of a thermostat in the active schedule, as parsed days (null without one)
function scheduleWeek(src, climate) {
  const week = (src.weeks()[climate] || {})[src.activeSchedule()];
  return Array.isArray(week) ? [0, 1, 2, 3, 4, 5, 6].map((i) => parseDay(week[i])) : null;
}

// That week with the layers that apply now over it: what the thermostat follows
function activeWeek(src, climate) {
  const week = scheduleWeek(src, climate);
  const applying = src.layersApplying();
  return week && week.map((day, i) => mergedDay(day, applying.map((id) => src.layerDay(climate, id, i))));
}

// A slot of a layer where the layer has nothing: no preset and no settings (as engine.is_gap)
const isGap = (s) => s.preset == null && !(s.settings && Object.keys(s.settings).length);

// The slot of a day running at a minute (null before its first slot)
const slotIn = (day, m) => day.reduce((found, s) => (s.start <= m ? s : found), null);

// A schedule's day with layers over it, top first (as engine.merge_days): at each time, the
// slot of the top layer that has one there, with its settings
function mergedDay(base, layers) {
  const out = [];
  for (const start of [...new Set([base, ...layers].flat().map((s) => s.start))].sort((a, b) => a - b)) {
    const slot = [...layers, base].map((day) => slotIn(day, start)).find((s) => s && !isGap(s));
    const merged = { ...slot, start };
    const last = out[out.length - 1];
    if (!last || serializeSlot({ ...last, start: 0 }) !== serializeSlot({ ...merged, start: 0 })) out.push(merged);
  }
  return out;
}

// The layer that gives a thermostat its slot at `date`, if any
function layerAt(src, climate, date) {
  const m = date.getHours() * 60 + date.getMinutes();
  const id = src.layersApplying().find((l) => {
    const slot = slotIn(src.layerDay(climate, l, (date.getDay() + 6) % 7), m);
    return slot && !isGap(slot);
  });
  return id ? src.layers(src.activeSchedule()).find((l) => l.id === id) || null : null;
}

// The slot running at `date`, in a week of parsed days
function slotAt(week, date) {
  const segs = (week && week[(date.getDay() + 6) % 7]) || [];
  const minute = date.getHours() * 60 + date.getMinutes();
  let slot = segs.length ? segs[0] : null;
  for (const s of segs) if (s.start <= minute) slot = s;
  return slot;
}

// The HVAC mode a new override takes (#91): the one of the slot planned now when it takes a
// setpoint; else the one the thermostat runs in; else the first one it lists. Null on a
// thermostat that only heats, as its slots say none (engine.slot_hvac_mode, slotModeOn): a
// heater, and a valve that lists heat and auto. A valve in auto takes its setpoint and keeps
// auto, during the override and after it. Heat tapped in the first row says heat. Null when
// Chauffage does not control the thermostat's HVAC mode (#159)
function defaultOverrideHvac(hass, src, climate) {
  if (!controlsHvac(climate)) return null;
  const choices = setpointModesOf(hass, climate);
  if (!choices.some((mode) => mode !== 'heat')) return null;
  const planned = (src.planned(climate) || {}).hvac_mode;
  if (choices.includes(planned)) return planned;
  const st = hass.states[climate];
  return st && choices.includes(st.state) ? st.state : choices[0];
}
// The HVAC mode of the override `d` (or of a new one) on a thermostat, among those that take a
// setpoint: its own, else the default. On a heater, the one set by hand on it, if any
function overrideHvacOn(d, hass, src, climate) {
  const own = setpointHvac(d);
  const fallback = defaultOverrideHvac(hass, src, climate);
  if (!fallback) return own;
  return setpointModesOf(hass, climate).includes(own) ? own : fallback;
}
const withHvac = (target, mode) => { const { hvac_mode: _, ...value } = target; return mode ? { ...value, hvac_mode: mode } : value; };

// The override `d` set to a preset (what it means on this thermostat, and which preset it is),
// until the same end; a new override without `d`. On an air conditioner it carries its HVAC
// mode. An off or a fan-only override becomes "on": a person who taps a preset on an off
// thermostat expects it to heat (#91)
function overrideWithPreset(d, src, climate, preset, hass) {
  const meaning = src.targets(climate)[preset];
  if (!meaning) return null;
  const target = withHvac(meaning, overrideHvacOn(d, hass, src, climate));
  return { ...(turnedOn(d, src) || newOverride(src, target)), target, preset };
}
// The override `d` as the base of an "on" override. An off override ends as the setting
// *Turned off* says, often much later: turned on, it starts now and lasts the override
// duration, as a new override does
function turnedOn(d, src) {
  if (!isOffOverride(d)) return d;
  const { ends_at: _, start: _s, end: _e, ...rest } = d;
  return { ...rest, ...newOverride(src, {}) };
}

// The override `d` set to heat, cool or heat/cool (the first row), until the same end. It keeps
// its preset when the preset has a value for that HVAC mode, or the temperature typed by the
// user. Otherwise (no override yet, off, fan only, a preset without a value there): the preset
// planned now if it has one for that HVAC mode, else the first preset that has
function overrideWithHvac(d, src, climate, mode, hass) {
  const targets = src.targets(climate);
  const offers = (id) => !!id && !!targets[id] && presetModes(targets[id]).includes(mode);
  d = turnedOn(d, src);
  const target = (d && d.target) || {};
  if (d && offers(d.preset)) return { ...d, target: withHvac(targets[d.preset], mode) };
  if (d && !d.preset && mode !== 'heat_cool' && ('temperature' in target || 'preset_mode' in target)) return { ...d, target: withHvac(target, mode) };
  // Back from fan only, dry or auto (an override, or the slot running now): the setpoint the
  // thermostat shows, within its limits, as a thermostat turned back on keeps it (#112). These
  // HVAC modes send none, so it is the one it had before
  const setpoint = ((hass && stateOf(hass, climate)) || { attributes: {} }).attributes.temperature;
  const idle = (m) => m !== 'off' && NO_PRESET_MODES.includes(m);
  // Without an override, the slot planned now says it, not the state: a valve runs in auto on its
  // schedule
  if (typeof setpoint === 'number' && mode !== 'heat_cool' && idle(d ? target.hvac_mode : (src.planned(climate) || {}).hvac_mode)) {
    const next = withHvac({ temperature: fitTemperature(hass, climate, setpoint) }, mode);
    if (!d) return newOverride(src, next);
    const { preset: _p, ...rest } = d;
    return { ...rest, target: next };
  }
  const planned = (src.planned(climate) || {}).preset;
  const preset = offers(planned) ? planned : src.presets().map((l) => l.id).find(offers);
  const next = withHvac(preset ? targets[preset] : {}, mode);
  const { ends_at: _, preset: _p, ...base } = d || newOverride(src, next);
  return { ...base, target: next, ...(preset ? { preset } : {}) };
}

// Resuming the schedule, as the value of an override: Off tapped on an "on" override during an
// off slot ends the override, as setting a thermostat back to what its slot plans by hand does
const RESUME = Symbol('resume');

// A new off override (#91): it ends as the setting *Turned off* says. Until the next
// slot, as the integration computes it (`next_slot_end`), a week later without one; for the
// override duration; or the sooner of both
function newOffOverride(src, climate) {
  const d = newOverride(src, { hvac_mode: 'off' });
  const setting = src.offOverrideEnd();
  const iso = (src.planned(climate) || {}).next_slot_end;
  if (setting === 'duration') return d;
  if (iso && (setting === 'next_slot' || parseDate(iso) <= parseDate(d.end))) return { ...d, end: iso, ends_at: 'next_slot' };
  return setting === 'next_slot' ? { ...d, end: new Date(parseDate(d.start).getTime() + 7 * DAY_MIN * 60000).toISOString() } : d;
}

// The override `d` turned off: off, and nothing else, until the end the setting *Turned off*
// gives from now, as a new off override (#91). An off override stays as it is. RESUME when the
// schedule plans off now
function overrideOff(d, src, climate, hass) {
  const planned = (src.planned(climate) || {}).hvac_mode === 'off';
  if (d && !isOffOverride(d) && planned) return RESUME;
  // No override, an off slot and a thermostat that is off: an override would change nothing
  if (!d && planned && hass && (hass.states[climate] || {}).state === 'off') return null;
  return isOffOverride(d) ? d : newOffOverride(src, climate);
}

// The override `d` set to an HVAC mode without a preset, until the same end: off (see
// overrideOff), or fan only, dry or auto and no setpoint; a new override without `d`. RESUME
// when the schedule plans that HVAC mode now. The HVAC mode the override already has changes
// nothing. Null: nothing to set
function overrideNoPreset(d, src, climate, mode, hass) {
  if (mode === 'off') return overrideOff(d, src, climate, hass);
  if (d && (src.planned(climate) || {}).hvac_mode === mode) return RESUME;
  if (d && d.target && d.target.hvac_mode === mode && !d.preset && !SETPOINT_KEYS.some((key) => key in d.target)) return d;
  const target = { hvac_mode: mode };
  d = turnedOn(d, src);
  if (!d) return newOverride(src, target);
  const { preset: _, ...rest } = d;
  return { ...rest, target };
}
// The override `d` set to an HVAC mode of the first row
const overrideWithMode = (d, src, climate, mode, hass) => (NO_PRESET_MODES.includes(mode)
  ? overrideNoPreset(d, src, climate, mode, hass) : overrideWithHvac(d, src, climate, mode, hass));
// The keys of a target that hold a setpoint
const SETPOINT_KEYS = ['temperature', 'preset_mode', 'cool_temperature', 'cool_preset_mode', 'target_temp_low', 'target_temp_high'];

// The override `d` set to a temperature (no longer a preset), until the same end; a new override
// without `d`. On an air conditioner it carries its HVAC mode: a
// cooling override cools. An off override becomes "on", as with a preset
function overrideWithTemperature(d, src, climate, value, hass) {
  // Heat/cool takes a range: a single temperature heats, or cools on a thermostat that does not heat
  const on = overrideHvacOn(d, hass, src, climate);
  const mode = on === 'heat_cool' ? setpointModesOf(hass, climate)[0] : on;
  if (!d) return newOverride(src, withHvac({ temperature: value }, mode));
  const { preset, ...rest } = turnedOn(d, src);
  const kept = Object.fromEntries(Object.entries(d.target || {}).filter(([key]) => !SETPOINT_KEYS.includes(key)));
  return { ...rest, target: withHvac({ ...kept, temperature: value }, mode) };
}
// An override as it is sent: without the fan and the vanes (#91). They stay as the thermostat
// has them; a preset's value that sets them only does so in a slot
function withoutAir(override) {
  if (!override || !override.target) return override;
  return { ...override, target: Object.fromEntries(Object.entries(override.target).filter(([key]) => !SETTING_ATTRS.includes(key))) };
}
// What Home Assistant reads as true or false in a template's text (any other text is false)
const BOOLEAN_WORDS = ['true', 'false', 'on', 'off', 'yes', 'no', '1', '0', 'enable', 'disable'];
// The card's options that only the Chauffage panel sets, for its pages: a page shows one view, a
// thermostat's sheet stacks its weeks without their chips, tabs or foot, and saves them together
const PANEL_OPTIONS = ['panel', 'view', 'schedule', 'schedule_tabs', 'week_only', 'flat', 'preset_definitions', 'history'];

// The width of a slot's handle, in pixels (see the style of .handle)
const HANDLE_WIDTH = 18;
// How far a finger moves sideways before it moves a time or a slot (#67), in pixels
const TOUCH_SLOP = 8;

class ChauffageProgrammeCard extends HTMLElement {
  // Tells the panel which version of the card the page defined first (cards before 0.8.1: none)
  static get version() {
    return VERSION;
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    linksByKeyboard(this.shadowRoot);
    this._drawn = new Set(); // the weeks drawn but not edited, see _week
    this._data = {};
    this._revisions = {};
    this._dirty = false;
    this._sel = null; // { climate, day, idx }
    this._focus = null; // last thermostat used (source of "Copier la semaine")
    this._drag = null;
    this._stamp = undefined;
    this._msg = '';
    this._rulesDraft = null; // activation rules being edited ({ rules, def })
    this._previewDelay = 400; // ms of pause in the typing before a rule is tried
    this._preview = null; // last try of the rules shown ({ rules, data })
    this._lastClick = null;
    this._renderedDay = null;
    // Internal clipboard: { segs, label }, shared between cards through localStorage
    this._clip = null;
    this._menu = null; // { climate, day, top, right } open row menu
    this._multiSel = false; // "Plusieurs" mode: clicking a thermostat adds / removes it
    // Overrides (temporary setpoints): sent to HA right away, without "Enregistrer"
    this._overrideSel = null; // { climate, day } override whose popover is open
    this._overrideDrag = null;
    this._overridePending = {}; // changes sent, waiting for the integration's update
    this._overrideStamp = undefined;
    // Measured temperature of the last 7 days, drawn over the bars: rows loaded (until a time), days drawn
    this._zoom = null; // { climate, day } shown larger (with the history)
    this._readTouch = false; // a finger reads the values along the bar shown larger
    this._history = { shown: false, rows: null, until: 0, days: null, loadedAt: 0, day: null, loading: false };
    // Identical days shown on one row (the user's choice on this device, else the card's option)
    this._groupPref = null;
    this._layersAll = false;
    this._rows = null; // rows of days drawn last, each edited as a whole
    try {
      this._history.shown = localStorage.getItem(LS_HISTORY) === '1';
      const g = localStorage.getItem(LS_GROUP);
      if (g === '1' || g === '0') this._groupPref = g === '1';
      this._layersAll = localStorage.getItem(LS_LAYERS) === '1';
    } catch (e) { /* ignore */ }
    this._bindEvents();
  }

  static getConfigElement() {
    return document.createElement('chauffage-programme-card-editor');
  }

  // A new card (Add card dialog): the thermostats that already have a schedule in Chauffage,
  // otherwise every thermostat, all shown at first (existing cards keep their choice)
  static async getStubConfig(hass) {
    const climates = Object.keys(hass.states).filter((e) => e.startsWith('climate.'));
    let src = dataSource(hass);
    if (src.available && !src.ready) {
      await new Promise((resolve) => {
        const stop = INTEGRATION.listen(() => { stop(); resolve(); });
        setTimeout(() => { stop(); resolve(); }, 2000);
      });
      src = dataSource(hass);
    }
    const scheduled = Object.keys(src.weeks()).filter((e) => hass.states[e]);
    return { thermostats: scheduled.length ? scheduled : climates, show: 'all' };
  }

  // A dashboard's configuration: the options the Chauffage panel sets for its own pages are not
  // options of a dashboard card (PANEL_OPTIONS), and are ignored there
  setConfig(config) {
    const own = { ...config };
    for (const key of PANEL_OPTIONS) delete own[key];
    this._setPanelConfig(own);
  }

  // The panel's pages set the card with their own options too (see ChauffagePanel)
  _setPanelConfig(config) {
    if (!config.thermostats || !config.thermostats.length) {
      const lang = config.language || (typeof navigator !== 'undefined' && navigator.language);
      throw new Error(makeLocale(null, lang).t('thermostatsRequired'));
    }
    this._config = {
      step: 15,
      ...config,
    };
    // A thermostat listed twice is shown once (its first entry)
    this._configured = config.thermostats.map((t) => (typeof t === 'string' ? { entity: t } : { ...t }))
      .filter((t, i, list) => list.findIndex((o) => o.entity === t.entity) === i);
    // Without the thermostats renamed in Home Assistant (see _setAside)
    this._thermostats = this._configured;
    this._asideKey = '';
    // The more-info block uses the options of the dashboard cards, not those of the panel's pages
    if (!config.panel) for (const k of Object.keys(MORE_INFO_CFG)) MORE_INFO_CFG[k] = this._config[k];
    this._shown = this._initialShown();
    this._schedule = null;
    // The schedule shown first (the Chauffage panel's ?schedule=), else the active schedule
    this._wantSchedule = config.schedule || null;
    // The view shown (a page of the Chauffage panel), else the weeks
    this._view = config.view || 'schedule';
    // In the panel, a thermostat's sheet shows the history or not for all its weeks (`history`)
    if (config.history != null) this._history.shown = !!config.history;
    if (this._hass) {
      this._setAside(this._source());
      this._render();
    }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._config) return;
    let need = first;
    // Language / time format / unit may change in the user's profile
    const loc = makeLocale(hass, this._config.language);
    if (!this._loc || loc.signature !== this._loc.signature) {
      this._loc = loc;
      need = true;
    }
    const src = this._source();
    if (src.available && !this._unlisten) {
      // Data pushed by the integration: same checks as a hass update
      this._unlisten = INTEGRATION.listen(() => { if (this._hass) this.hass = this._hass; });
    }
    if (src.available !== this._available) {
      this._available = src.available; // the integration deleted or disabled, or back
      need = true;
    }
    if (this._setAside(src)) need = true;
    // What the card says instead of the weeks: "…", then "restart Home Assistant" when the
    // data that comes is an older integration's
    const notice = sourceNotice(src);
    const noticeKey = notice ? notice.text || 'loading' : '';
    if (noticeKey !== this._noticeKey) {
      this._noticeKey = noticeKey;
      need = true;
    }
    const stamp = src.stamps.weeks;
    if ((stamp !== this._stamp || !this._data) && !this._dirty && !this._drag && !this._ldrag) {
      this._load();
      this._stamp = stamp;
      need = true;
    }
    const dstamp = src.stamps.overrides;
    if (dstamp !== this._overrideStamp && !this._overrideDrag && !this._drag) {
      this._overrideStamp = dstamp;
      this._overridePending = {};
      need = true;
    }
    // Active schedule changed (from the card, another dashboard or an automation), or the icon of a
    // schedule chosen in Home Assistant: redraw the active-schedule marker, the tabs and the
    // "activate" bar
    const scheduleStamp = src.stamps.schedule;
    if (scheduleStamp !== this._scheduleState && !this._drag && !this._overrideDrag) {
      this._scheduleState = scheduleStamp;
      need = true;
    }
    // A schedule's layers, their weeks, or which apply now changed: redraw the rows
    if (src.stamps.layers !== this._layersStamp && !this._drag && !this._overrideDrag) {
      this._layersStamp = src.stamps.layers;
      need = true;
    }
    // A thermostat paused or resumed (switch, another card): redraw its notice and rows
    if (src.stamps.thermostats !== this._thermostatsStamp && !this._drag && !this._overrideDrag) {
      this._thermostatsStamp = src.stamps.thermostats;
      need = true;
    }
    // An entity the card opens renamed, or a thermostat given another device: redraw its links
    const links = `${src.stamps.entities} ${this._thermostats.map((t) => deviceOf(hass, t.entity)).join(' ')}`;
    if (links !== this._linksStamp && !this._drag && !this._overrideDrag) {
      this._linksStamp = links;
      need = true;
    }
    // The access level changed (#99): the tools appear or go at once. Without Plan, what was being
    // edited closes; the weeks not saved yet stay until Cancel
    if (src.stamps.access !== this._accessStamp) {
      this._accessStamp = src.stamps.access;
      if (this._drag && !this._mayEdit(this._drag.climate)) this._cancelDrag();
      if (this._sel && !this._mayEdit(this._sel.climate)) this._sel = null;
      if (!src.plannable) {
        this._schedEd = null;
        this._copyWeekMenu = null;
      }
      need = true;
    }
    // Activation rules changed, or one became true or false: redraw the "Rules" view
    if (src.stamps.rules !== this._rulesStamp) {
      this._rulesStamp = src.stamps.rules;
      if (this._view === 'rules') need = true;
    }
    if (src.ready && this._wantSchedule && this._schedules().includes(this._wantSchedule)) {
      this._schedule = this._wantSchedule; // created from this card, or asked by its config
      this._wantSchedule = null;
      need = true;
    } else if (src.ready && (!this._schedule || !this._schedules().includes(this._schedule))) {
      const active = this._activeSchedule();
      this._schedule = this._schedules().includes(active) ? active : this._schedules()[0];
      need = true;
    }
    if (need) this._render();
    else this._updateLive();
    this._refreshHistory();
  }

  // A thermostat renamed in Home Assistant: the configuration still holds its former id. Like
  // HA's own cards, the card does not change it by itself: it sets it aside with a notice, and
  // its editor offers the new id
  _setAside(src) {
    const aside = this._configured.filter((t) => renamedTo(this._hass, src, t.entity)).map((t) => t.entity);
    const key = aside.join(' ');
    if (key === this._asideKey) return false;
    // Set aside before, not any more: an entity has that id again, shown again
    const back = this._asideKey.split(' ').filter((e) => e && !aside.includes(e));
    this._asideKey = key;
    this._thermostats = this._configured.filter((t) => !aside.includes(t.entity));
    this._shown = this._thermostats.map((t) => t.entity)
      .filter((e) => (this._shown.includes(e) || back.includes(e)) && !aside.includes(e));
    if (!this._shown.length) this._shown = this._initialShown();
    return true;
  }

  // Thermostats shown at first: those chosen last on this device, else the config's `show`.
  // A preview (Add card dialog, card editor) shows what its config says.
  _initialShown() {
    const all = this._thermostats.map((t) => t.entity);
    if (!all.length) return []; // all renamed (see _setAside)
    const show = this._config.show;
    let saved = null;
    this._shownForPreview = this._isPreview();
    if (!this._shownForPreview) {
      try { saved = JSON.parse(localStorage.getItem(LS_KEY)); } catch (e) { /* ignore */ }
    }
    const fromSaved = Array.isArray(saved) ? all.filter((e) => saved.includes(e)) : [];
    // In the "By card" list, a small preview: the first thermostat, even for a new card's `show: all`
    const fromConfig = show === 'all' && !this._inCardPicker() ? all
      : Array.isArray(show) ? all.filter((e) => show.includes(e)) : [all[0]];
    return fromSaved.length ? fromSaved : fromConfig.length ? fromConfig : [all[0]];
  }

  // HA sets `preview` on the cards it previews (suggestions, card editor), after their config;
  // the cards of the "By card" list are not marked, but shown in its <hui-card-picker>
  _isPreview() {
    return !!this._previewed || this._inCardPicker();
  }

  _inCardPicker() {
    const root = this.getRootNode && this.getRootNode();
    return !!(root && root.host && root.host.localName === 'hui-card-picker');
  }

  get preview() { return !!this._previewed; }

  set preview(value) {
    this._previewed = !!value;
    this._previewChanged();
  }

  _previewChanged() {
    if (!this._config || this._isPreview() === this._shownForPreview) return;
    this._shown = this._initialShown();
    if (this._hass) this._render();
  }

  connectedCallback() {
    this._previewChanged();
    this._timer = setInterval(() => {
      if (this._drag || this._overrideDrag) return;
      this._refreshHistory();
      // Full redraw on a new day or during an override (it moves with the time)
      if (this._renderedDay !== todayIdx() || Object.keys(this._overrides()).length) this._render();
      else this._updateLive();
    }, 30000);
    // Closes the row menu / popovers on a click outside the card or the Escape key
    const closePopups = () => {
      if (!this._menu && !this._sel && !this._lsel && !this._overrideSel && !this._schedEd && !this._cell && !this._thMore && !this._copyWeekMenu) return;
      this._menu = null;
      this._copyWeekMenu = null;
      this._thMore = null;
      this._forgetAsk = null;
      this._cell = null;
      this._schedEd = null;
      this._sel = null;
      this._lsel = null;
      this._overrideSel = null;
      this._render();
    };
    // A press outside the card closes its menus; not the ⋮ of the panel's page, which opens and
    // closes the menu of a schedule's page itself. The settings dialog opens on top of a popover:
    // a press or Escape in the dialog leaves the popover open under it
    this._onDocDown = (e) => {
      const path = e.composedPath();
      if (fromSettings(e)) return;
      if (!path.includes(this) && !path.some((n) => n.matches && n.matches('[data-page-menu]'))) closePopups();
    };
    this._onKey = (e) => {
      if (e.key === 'Escape' && !fromSettings(e)) closePopups();
    };
    document.addEventListener('pointerdown', this._onDocDown, true);
    document.addEventListener('keydown', this._onKey);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    if (this._unlisten) this._unlisten();
    this._unlisten = null;
    clearTimeout(this._previewTimer);
    this._closePreview();
    this._previewKey = null;
    document.removeEventListener('pointerdown', this._onDocDown, true);
    document.removeEventListener('keydown', this._onKey);
  }

  getCardSize() {
    return 4 + 7 * this._shown.length;
  }

  // Sections view: as wide as the section by default; narrower than half of it, the bars
  // of the week can no longer be read (#10)
  getGridOptions() {
    return { columns: 'full', min_columns: 6 };
  }

  // ---------- data ----------

  _source() {
    return dataSource(this._hass);
  }

  _reloadPage() {
    reloadPage();
  }

  // Presets as shown (columns, legend, slot popover): from the coldest to the warmest default
  // temperature; the integration keeps them in their own order
  _presets() {
    return sortedPresets(this._source(), this._loc);
  }

  _preset(id) {
    return presetOf(this._presets(), id, this._loc);
  }

  _schedules() {
    return this._source().schedules();
  }

  _activeSchedule() {
    return this._source().activeSchedule();
  }

  _scheduleName(id) {
    return this._source().scheduleName(id);
  }

  _load() {
    const src = this._source();
    this._data = {};
    this._trial = null;
    this._drawn = new Set();
    this._revision = src.revision;
    this._revisions = {};
    for (const [climate, bySchedule] of Object.entries(src.weeks())) {
      if (!bySchedule || typeof bySchedule !== 'object') continue;
      this._data[climate] = {};
      for (const [schedule, week] of Object.entries(bySchedule)) {
        if (!Array.isArray(week)) continue;
        this._data[climate][schedule] = [0, 1, 2, 3, 4, 5, 6].map((i) => parseDay(week[i]));
      }
      this._revisions[climate] = src.revisionOf(climate);
    }
    this._loadedWeeks = this._serialized();
    // The thermostats' days in every schedule's layers, as blocks
    this._layerData = {};
    for (const climate of Object.keys(this._data)) {
      this._layerData[climate] = {};
      for (const schedule of src.schedules()) {
        for (const layer of src.layers(schedule)) {
          this._layerData[climate][layer.id] = [0, 1, 2, 3, 4, 5, 6].map((d) => layerBlocks(src.layerDay(climate, layer.id, d)));
        }
      }
    }
    this._loadedLayers = this._serializedLayers();
  }

  // {climate: JSON of its layer weeks}, to send only the thermostats whose layers changed
  _serializedLayers() {
    const out = {};
    for (const [climate, byLayer] of Object.entries(this._layerData || {})) {
      out[climate] = JSON.stringify(Object.fromEntries(Object.keys(byLayer).sort()
        .map((layer) => [layer, byLayer[layer].map(layerSlots)])));
    }
    return out;
  }

  // A thermostat's blocks in a layer on a day (edited in place)
  _layerBlocks(climate, layer, day) {
    if (!this._layerData[climate]) this._layerData[climate] = {};
    if (!this._layerData[climate][layer]) this._layerData[climate][layer] = [0, 1, 2, 3, 4, 5, 6].map(() => []);
    return this._layerData[climate][layer][day];
  }

  // The schedule shown has layers: its rows are shown, and edited once opened
  _layered() {
    return this._source().layers(this._schedule).length > 0;
  }

  // The row of a thermostat opened for editing (schedule with layers)
  _isOpen(climate, day) {
    const e = this._expanded;
    return !!e && e.climate === climate && this._rowOf(e.day)[0] === day;
  }

  // An edit of a layer's day goes to every day of the row
  _layerCommit(climate, layer, day) {
    const week = this._layerData[climate][layer];
    week[day].sort((a, b) => a.start - b.start);
    for (const d of this._rowOf(day)) if (d !== day) week[d] = week[day].map((b) => ({ ...b }));
    this._dirty = true;
    this._msg = '';
    this._render();
  }

  // A new block where the layer has nothing: an hour, up to the next block
  _addLayerBlock(climate, layer, day, m) {
    const blocks = this._layerBlocks(climate, layer, day);
    const start = Math.max(0, Math.min(DAY_MIN - this._config.step, Math.floor(m / this._config.step) * this._config.step));
    if (blocks.some((b) => b.start <= start && start < b.end)) return;
    const next = blocks.filter((b) => b.start > start).reduce((min, b) => Math.min(min, b.start), DAY_MIN);
    const end = Math.min(start + 60, next);
    const ids = this._presets().map((x) => x.id);
    blocks.push({ start, end, preset: ids.includes('comfort') ? 'comfort' : ids[0] });
    this._lsel = null;
    this._layerCommit(climate, layer, day);
  }

  // {climate: JSON of its weeks by schedule}, to send only the thermostats changed. A week the
  // card only drew (see _week) and nobody edited is left out: saving another thermostat must not
  // schedule this one
  _serialized() {
    const out = {};
    for (const [climate, bySchedule] of Object.entries(this._data)) {
      const weeks = Object.keys(bySchedule).sort()
        .map((schedule) => [schedule, bySchedule[schedule].map(serializeDay)])
        .filter(([schedule, week]) => !(this._drawn.has(`${climate}|${schedule}`)
          && JSON.stringify(week) === JSON.stringify(Array(7).fill(serializeDay(NEW_DAY)))));
      if (weeks.length) out[climate] = JSON.stringify(Object.fromEntries(weeks));
    }
    return out;
  }

  // A thermostat's week in a schedule; a week it does not have yet is drawn as a new schedule's
  // week (eco all week)
  _week(climate, schedule = this._schedule) {
    if (!this._data[climate]) this._data[climate] = {};
    if (!this._data[climate][schedule]) {
      this._data[climate][schedule] = [0, 1, 2, 3, 4, 5, 6].map(() => NEW_DAY.map((s) => ({ ...s })));
      this._drawn.add(`${climate}|${schedule}`);
    }
    return this._data[climate][schedule];
  }

  // Identical days on one row (the user's choice on this device, else the card's option); not
  // with the history, which differs from day to day
  _grouped() {
    if (this._history.shown) return false;
    if (this._config.panel && this._config.group_days != null) return this._config.group_days;
    return this._groupPref ?? this._config.group_days !== false;
  }

  // Rows of days, in display order: one per day, or the days identical for every thermostat
  // shown on one row. What points at a day (selected slot, open menu, copied day) follows the
  // first day of its row, which draws it.
  _layoutRows() {
    const order = this._loc.dayOrder;
    this._rows = this._grouped()
      ? rowsOfDays(order, (d) => this._shown.map((c) => serializeDay(dayOn(this._hass, c, this._week(c)[d])).join(',')
        + this._source().layers(this._schedule).map((l) => JSON.stringify(this._layerBlocks(c, l.id, d))).join('')).join('|'))
      : order.map((d) => [d]);
    for (const ref of [this._sel, this._menu]) if (ref) ref.day = this._rowOf(ref.day)[0];
  }

  // The days of the row a day is drawn in (the day alone before the first drawing)
  _rowOf(day) {
    return (this._rows && this._rows.find((r) => r.includes(day))) || [day];
  }

  _rowLabel(day, style) {
    return this._loc.daysLabel(this._rowOf(day), style);
  }

  // An edit of a row's day goes to every day of the row
  _spread(climate, day) {
    const week = this._week(climate);
    for (const d of this._rowOf(day)) if (d !== day) week[d] = clone(week[day]);
  }

  _name(entity) {
    const t = this._thermostats.find((x) => x.entity === entity);
    return thermostatName(this._hass, entity, t && t.name);
  }

  _focusClimate() {
    return this._shown.includes(this._focus) ? this._focus : this._shown[0];
  }

  _snap(m) {
    const step = this._config.step;
    return Math.round(m / step) * step;
  }

  // A piece the card cut (a double tap, Insert a slot) starts like the slot it is cut from, with
  // its popover open: the user says what it is. The piece is marked (`cut`). Left as it was cut,
  // the piece joins its slot again when the popover closes, when another slot is opened, when
  // another schedule is shown or when the weeks are saved (`force`), on every day of its row.
  // A slot the user set to the same as its neighbor is not a piece of the card's: it stays
  // (docs/decisions.md, "Card"). The preset a slot had before an HVAC mode without one
  // (`_trial`) is forgotten then too
  _settle(force = false) {
    const sel = this._sel;
    const at = sel && (this._week(sel.climate)[sel.day] || [])[sel.idx];
    const trial = this._trial;
    if (trial && (force || !at || this._schedule !== trial.schedule || sel.climate !== trial.climate || sel.day !== trial.day || at.start !== trial.start)) this._trial = null;
    // The pieces of the row whose piece is selected wait
    const open = !force && at && at.cut ? this._rowOf(sel.day).map((d) => this._week(sel.climate)[d]) : [];
    const days = Object.values(this._data).flatMap((weeks) => Object.values(weeks).flat())
      .filter((segs) => !open.includes(segs) && segs.some((slot) => slot.cut));
    if (!days.length) return;
    for (const segs of days) {
      // In place: an edit under way holds the day's slots
      segs.splice(0, segs.length, ...segs.filter((slot, i) => !(i > 0 && slot.cut && sameSlot(segs[i - 1], slot))));
      segs.forEach((slot) => { delete slot.cut; });
    }
    if (at) this._week(sel.climate)[sel.day].forEach((slot, i) => { if (slot.start <= at.start) sel.idx = i; });
    // Nothing left to save when the piece was the only edit
    if (this._dirty && this._loadedWeeks && JSON.stringify(this._serialized()) === JSON.stringify(this._loadedWeeks)) this._dirty = false;
  }

  // An edit of a day's slots: spread to the days of its row, then drawn. Two slots that are the
  // same stay two slots. The slots the user did not touch stay as they are stored: a slot
  // without an HVAC mode is not given the one it runs in (docs/decisions.md, "Card")
  _commit(climate, day, keepMin) {
    const week = this._week(climate);
    week[day] = normalize(week[day]);
    this._spread(climate, day);
    if (keepMin != null) {
      let idx = 0;
      week[day].forEach((s, i) => { if (s.start <= keepMin) idx = i; });
      this._sel = { climate, day, idx };
    }
    this._focus = climate;
    this._dirty = true;
    this._msg = '';
    this._render();
  }

  // ---------- overrides ----------

  _overrides() {
    const raw = this._hass ? this._source().overrides() : {};
    const out = raw && typeof raw === 'object' ? { ...raw } : {};
    for (const [c, d] of Object.entries(this._overridePending)) {
      if (d) out[c] = d;
      else delete out[c];
    }
    const now = new Date();
    for (const [c, d] of Object.entries(out)) {
      if (!d || !(parseDate(d.end) > now)) delete out[c];
    }
    return out;
  }

  _overridePieces(climate) {
    return overridePieces(this._overrides()[climate]);
  }

  _overrideLabel(d) {
    return overrideLabel(d, this._loc, this._presets());
  }

  async _sendOverride(climate, override) {
    override = withoutAir(override);
    this._overridePending[climate] = override;
    if (!override) this._overrideSel = null;
    this._render();
    try {
      await this._source().setOverride(climate, override, this._changeSource());
    } catch (e) {
      delete this._overridePending[climate];
      this._msg = errorText(this._loc.t, e);
      this._render();
    }
  }

  // A time field left: its time is applied, for the slot or the thermostat it was typed for (a tap
  // outside the card may have closed the popover meanwhile). `next` is the field Tab goes to.
  _timeFieldDone(el, next) {
    // Tab to another time field: applied once that field has the focus, so that the redraw waits
    // until the time fields are left, instead of replacing the field being typed in
    if (next && next.matches && next.matches('input.time')) {
      setTimeout(() => this._timeFieldDone(el));
      return;
    }
    timeFieldDone(this, el, (minutes) => {
      if (el.dataset.edge) this._setEdge(el.dataset.edge, minutes, JSON.parse(el.dataset.slot));
      else this._setOverrideEnd(el.dataset.overrideEnd, endOfField(el, minutes));
    });
  }

  // New end (Date): at least one step after now
  _setOverrideEnd(climate, endsAt) {
    const d = this._overrides()[climate];
    if (!d) return;
    const min = new Date(Date.now() + this._config.step * 60000);
    const f = endsAt < min ? min : endsAt;
    const { ends_at: _reason, ...chosen } = d; // an end the user chooses: no longer the next slot
    this._sendOverride(climate, { ...chosen, end: f.toISOString() });
  }

  // A drag abandoned (a scroll, #67): its slots go back to where they were, nothing to save
  _cancelDrag() {
    const d = this._drag;
    if (!d) return;
    this._drag = null;
    const segs = this._week(d.climate)[d.day];
    d.orig.forEach((start, i) => { if (segs[i]) segs[i].start = start; });
    this._layoutBar(d.bar, segs);
    d.bar.querySelectorAll('.handle.drag').forEach((el) => el.classList.remove('drag'));
  }

  async _save() {
    const src = this._source();
    if (!src.plannable || !this._maySave()) {
      this._msg = this._loc.t('unauthorized');
      this._render();
      return false;
    }
    this._settle(true);
    const now = this._serialized();
    // Only the thermostats changed, each against its revision (another card may edit the others)
    const loaded = this._loadedWeeks || {};
    const changed = Object.keys(now).filter((c) => !src.perThermostat || now[c] !== loaded[c]);
    const out = Object.fromEntries(changed.map((c) => [c, JSON.parse(now[c])]));
    const layersNow = this._serializedLayers();
    const layersLoaded = this._loadedLayers || {};
    const layersChanged = Object.keys(layersNow).filter((c) => layersNow[c] !== layersLoaded[c]);
    const layerWeeks = Object.fromEntries(layersChanged.map((c) => [c, JSON.parse(layersNow[c])]));
    const sent = [...new Set([...changed, ...layersChanged])];
    const revisions = src.perThermostat ? Object.fromEntries(sent.map((c) => [c, this._revisions[c] ?? null])) : null;
    try {
      // Edits undone: nothing to send (a save would realign every thermostat)
      const result = sent.length ? await src.saveWeeks(out, this._revision, revisions, layerWeeks) : null;
      if (result && result.revision != null) this._revision = result.revision;
      if (result && result.revisions) Object.assign(this._revisions, result.revisions);
      this._loadedWeeks = now;
      this._loadedLayers = layersNow;
      this._dirty = false;
      this._msg = this._loc.t('saved');
      this._render();
      return true;
    } catch (e) {
      // Integration: edited elsewhere since this copy was loaded
      this._msg = e && e.code === 'stale' ? this._loc.t('stale') : errorText(this._loc.t, e);
      this._render();
      return false;
    }
  }

  // ---------- rendering ----------

  // A chip only names its thermostat, with a mark when it is missing, off, paused or on a
  // temporary setpoint: short, so that the chips do not move
  _chipMark(climate) {
    const st = this._hass.states[climate];
    if (!st) return '?';
    if (this._source().paused(climate)) return this._loc.t('paused');
    if (this._overrides()[climate]) return '⏱';
    // Why it protects itself, when the integration knows (a VTherm's window, auto start/stop)
    const cause = causeText(this._source(), climate, this._loc);
    if (cause) return cause.short;
    return st.state !== 'off' ? '' : this._loc.t('off');
  }

  _updateLive() {
    const root = this.shadowRoot;
    root.querySelectorAll('.chip[data-climate] .live').forEach((el) => {
      el.textContent = this._chipMark(el.parentElement.dataset.climate);
    });
    root.querySelectorAll('.now').forEach((el) => { el.style.left = `${pct(nowMin())}%`; });
    // The override field that shows the thermostat's setpoint follows it (not while typed in)
    const input = root.querySelector('.override-ed input[data-live]');
    if (input && root.activeElement !== input) {
      const st = this._hass.states[this._overrideSel.climate];
      const temperature = st && st.attributes.temperature;
      input.value = temperature != null ? this._loc.number(temperature) : '';
    }
  }

  // ---------- history of the measured temperature ----------

  // Loads the last 7 days from the recorder while the history is shown: at once when asked
  // (`force`), on a new day, otherwise once it is older than 5 minutes
  _refreshHistory(force = false) {
    const h = this._history;
    if (!h.shown || h.loading || !this._hass || !this._config) return;
    if (!force && h.day === todayIdx() && Date.now() - h.loadedAt < HISTORY_MAX_AGE) return;
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (HISTORY_DAYS - 1));
    // Once loaded, only what is new (from a minute before the last load)
    const since = h.rows ? new Date(Math.max(start.getTime(), h.until - RECORDER_DELAY)) : start;
    h.loading = true;
    h.loadedAt = Date.now();
    h.day = todayIdx();
    if (!h.days) this._render(); // the button shows the loading
    return this._fetchHistory(since, now)
      .then((rows) => {
        h.rows = mergeRows(h.rows, rows, since.getTime() / 1000, start.getTime() / 1000);
        h.until = now.getTime();
        h.days = historyDays(h.rows, now);
      })
      .catch((e) => { this._msg = this._loc.t('historyUnavailable', { message: (e && e.message) || e }); })
      .then(() => {
        h.loading = false;
        if (h.shown && !this._drag && !this._overrideDrag) this._render();
      });
  }

  // Rows of every thermostat of the card from the integration, which only sends the two
  // temperatures; an integration updated but not restarted yet does not know the command:
  // Home Assistant's own history then (every attribute: much bigger)
  _fetchHistory(since, now) {
    const msg = { entity_ids: this._thermostats.map((t) => t.entity), start_time: since.toISOString(), end_time: now.toISOString() };
    return Promise.resolve()
      .then(() => this._hass.callWS({ type: 'chauffage/history', ...msg }))
      .catch((e) => {
        if (!e || e.code !== 'unknown_command') throw e;
        return this._hass.callWS({ type: 'history/history_during_period', ...msg, minimal_response: false, no_attributes: false, significant_changes_only: false })
          .then(rowsOfStates);
      });
  }

  // Cancel: the weeks go back as they were saved (the card's bar, or the panel's for a page)
  _discard() {
    this._dirty = false;
    this._sel = null;
    this._msg = '';
    this._load();
    this._render();
  }

  // A thermostat's page in the panel: its switches group the days and show the history of every
  // week, in place, keeping the edits not saved yet
  _setWeekView(groupDays, history) {
    this._config.group_days = groupDays;
    this._history.shown = history;
    if (!history) this._zoom = null;
    this._render();
    if (history) this._refreshHistory(true);
  }

  _toggleHistory() {
    const h = this._history;
    h.shown = !h.shown;
    if (!h.shown) this._zoom = null;
    try { localStorage.setItem(LS_HISTORY, h.shown ? '1' : '0'); } catch (e) { /* ignore */ }
    this._render();
    if (h.shown) this._refreshHistory(true);
  }

  _toggleZoom(climate, day) {
    this._zoom = this._isZoomed(climate, day) ? null : { climate, day };
    this._render();
  }

  _historyOf(climate, day) {
    const h = this._history;
    return h.shown && h.days && h.days[climate] ? h.days[climate][day] : null;
  }

  _isZoomed(climate, day) {
    const z = this._zoom;
    return !!z && z.climate === climate && z.day === day && !!this._historyOf(climate, day);
  }

  // Scale of a bar: the measured temperatures and the setpoints close to them, of the thermostat's
  // 7 days (comparable days), or of the day alone when it is shown larger (its details)
  _historyScale(climate, day) {
    const days = this._isZoomed(climate, day) ? [this._history.days[climate][day]] : this._history.days[climate];
    const values = days.flatMap((x) => x.current.flat().map(([, v]) => v));
    let lo = Math.min(...values);
    let hi = Math.max(...values);
    for (const v of days.flatMap((x) => x.target.flat().map(([, t]) => t))) {
      if (v >= lo - SETPOINT_MARGIN && v <= hi + SETPOINT_MARGIN) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    }
    if (hi - lo < 2) { lo = (lo + hi) / 2 - 1; hi = lo + 2; }
    // Position (% of the bar's height, from the top) of a temperature; out of the scale: on the edge
    return { lo, hi, y: (v) => Math.max(3, Math.min(97, 90 - ((v - lo) / (hi - lo)) * 80)) };
  }

  // Measured temperature and setpoint applied (over it); a setpoint far from the measured
  // temperatures (frost protection at night…) stays on the edge of the bar
  _historyHtml(climate, day) {
    const hd = this._historyOf(climate, day);
    if (!hd || !hd.current.length) return '';
    const scale = this._historyScale(climate, day);
    const y = (v) => scale.y(v).toFixed(1);
    const steps = (lines) => lines.map((l) => l.map(([m, v], i) => {
      if (!i) return `M${m} ${y(v)}`;
      return y(v) === y(l[i - 1][1]) ? `H${m}` : `H${m} V${y(v)}`;
    }).join(' ')).join(' ');
    // Measured: straight lines between the values, held flat until MEASURE_RAMP minutes before a
    // change (the rows only come when the value changes: no slope over hours)
    const measured = hd.current.map((l) => l.flatMap(([m, v], i) => {
      if (!i) return [`M${m} ${y(v)}`];
      const [m0, v0] = l[i - 1];
      const hold = v !== v0 && m - m0 > MEASURE_RAMP ? [`L${m - MEASURE_RAMP} ${y(v0)}`] : [];
      return [...hold, `L${m} ${y(v)}`];
    }).join(' ')).join(' ');
    const target = steps(hd.target);
    // Two layers: only the setpoint has a shadow
    const layer = (cls, path) => `<svg class="history${cls}" viewBox="0 0 ${DAY_MIN} 100" preserveAspectRatio="none" aria-hidden="true">${path}</svg>`;
    return layer('', `<path class="measured" d="${measured}"/>`)
      + (target ? layer(' setpoint', `<path class="target" d="${target}"/>`) : '')
      + (this._isZoomed(climate, day) ? this._zoomHtml(scale) : '');
  }

  // A day shown larger: a scale in degrees (a line every 1, 2 or 5°), and the readout of the values
  // under the mouse or the finger
  _zoomHtml({ lo, hi, y }) {
    const step = hi - lo <= 6 ? 1 : hi - lo <= 12 ? 2 : 5;
    const marks = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) marks.push(v);
    const axis = marks.map((v) => `<i style="top:${y(v).toFixed(1)}%"></i><span style="top:${y(v).toFixed(1)}%">${this._loc.number(v)}°</span>`).join('');
    return `<div class="yaxis">${axis}</div><div class="cross" hidden></div><div class="readout" hidden></div>`;
  }

  // "07:00 · 18.2° · setpoint 20°": the values at a minute of a day shown with its history
  _readoutText(climate, day, m) {
    const hd = this._historyOf(climate, day);
    const at = (lines) => {
      const v = lines.map((l) => curveValue(l, m)).find((x) => x != null);
      return v == null ? '–' : `${this._loc.number(Math.round(v * 10) / 10)}°`;
    };
    return this._loc.t('readout', { time: this._loc.time(m), measured: at(hd.current), setpoint: at(hd.target) });
  }

  _showReadout(bar, clientX) {
    const climate = bar.dataset.climate;
    const day = Number(bar.dataset.day);
    if (!this._historyOf(climate, day)) return;
    const m = Math.min(DAY_MIN - 1, Math.round(this._minuteAt(bar, clientX)));
    const cross = bar.querySelector('.cross');
    const readout = bar.querySelector('.readout');
    cross.hidden = false;
    readout.hidden = false;
    cross.style.left = `${pct(m)}%`;
    readout.style.left = `${pct(m)}%`;
    readout.classList.toggle('left', m > DAY_MIN / 2); // stays inside the bar
    readout.textContent = this._readoutText(climate, day, m);
  }

  _hideReadout(bar) {
    bar.querySelectorAll('.cross, .readout').forEach((el) => { el.hidden = true; });
  }

  // " · measured 18.2–19.6° · setpoint 20°" for a slot of a day shown with its history
  _measuredText(climate, day, start, end) {
    const hd = this._historyOf(climate, day);
    if (!hd) return '';
    const fmt = (v) => this._loc.number(Math.round(v * 10) / 10);
    const range = (lines, key) => {
      const values = lines.flatMap((l) => [
        curveValue(l, start), ...l.filter(([m]) => m > start && m < end).map(([, v]) => v),
      ]).filter((v) => v != null);
      if (!values.length) return '';
      const [min, max] = [Math.min(...values), Math.max(...values)].map(fmt);
      return ` · ${this._loc.t(key, { range: min === max ? min : `${min}–${max}` })}`;
    };
    return range(hd.current, 'measured') + range(hd.target, 'setpoint');
  }

  // A slot's name: "Off" for an off slot, "Fan only" for a fan-only slot, else its preset's
  _slotLabel(s) {
    return slotName(s, this._presets(), this._loc);
  }

  // The HVAC modes without a preset in the legend, after the presets ("Off", "Fan only", "Dry",
  // "Auto"): each only when a shown week has such a slot
  _legendOffHtml() {
    const has = (mode) => this._shown.some((climate) => this._week(climate).some((segs) => segs.some((s) => slotMode(s) === mode)));
    return NO_PRESET_MODES.filter(has).map((mode) => {
      const swatch = mode === 'fan_only' ? '<i class="fan"></i>' : `<i style="${hvacSlotStyle(mode)}"></i>`;
      return `<span class="legend-off${mode === 'fan_only' ? ' legend-fan' : ''}">${swatch}${hvacIcon(mode)}${esc(mode === 'off' ? this._loc.t('legendOff') : modeName(this._loc, mode))}</span>`;
    }).join('');
  }

  // Heat/cool in the legend, when a week shown has such a slot: the two colors of its preset,
  // split as in the week
  _legendHeatCoolHtml() {
    for (const climate of this._shown) {
      const slot = this._week(climate).flat().find((s) => slotModeOn(this._hass, climate, s) === 'heat_cool');
      if (slot) {
        return `<span class="legend-mode legend-heat-cool"><i style="background:${presetColorIn(this._preset(slot.preset), 'heat_cool')}"></i>${hvacIcon('heat_cool')}${esc(modeName(this._loc, 'heat_cool'))}</span>`;
      }
    }
    return '';
  }

  // The HVAC modes a shown thermostat can use a preset in: the legend lists a preset only with
  // the colors it can have in the weeks shown
  _legendModes(preset) {
    const modes = new Set();
    for (const climate of this._shown) for (const mode of presetModes(this._targetOf(climate, preset))) modes.add(mode);
    return modes;
  }

  // Whether a shown thermostat has cooling slots: the legend then shows each preset's cool color
  // too. Not without control of its HVAC mode (#159): no slot cools
  _showsCool() {
    return this._shown.some((climate) => listsMode(this._hass, climate, 'cool') && controlsHvac(climate));
  }

  _segInner(start, end, s) {
    const dur = end - start;
    const compact = this._shown.length > 1;
    const wide = this._loc.hour12 ? 25 : 0; // "6:30 AM" needs more room than "06:30"
    const forTime = (compact ? 60 : 75) + wide;
    const forLabel = (compact ? 180 : 150) + wide;
    // On an off slot and a fan-only slot, the word wins over the time: a phone has no tooltip
    // to say what the color means. Too narrow for the word, the icon alone, larger
    // A heat/cool slot too: its two colors are no preset's color, so its name says which one
    const off = hasNoPreset(s) || slotMode(s) === 'heat_cool';
    const t = dur >= (off ? forLabel : forTime) ? this._loc.time(start) : '';
    const l = dur >= (off ? forTime : forLabel) ? esc(this._slotLabel(s)) : '';
    // Markers on the time's line, kept even in a narrow segment, so a slot's settings are never
    // invisible: the icon of the slot's HVAC mode ("00:00 ⏻", a fan, a snowflake, a flame), then
    // a mark when the slot sets the fan or the vanes; the name goes on the next line in a tall bar
    const tuned = Object.keys(airSettings(s)).length ? '<ha-icon class="air" icon="mdi:tune-variant"></ha-icon>' : '';
    const marker = `${hvacIcon(slotMode(s))}${tuned}`;
    return `<span class="t${marker && !t && !l ? ' alone' : ''}">${t}${marker}</span><span class="l">${l}</span>`;
  }

  _barHtml(climate, stored, days, showNow) {
    const d = days[0];
    const segs = dayOn(this._hass, climate, stored); // an air conditioner's slots heat or cool
    const editable = this._mayEdit(climate); // read-only: no handle, no slot to move
    const segHtml = segs
      .map((s, i) => {
        const end = i < segs.length - 1 ? segs[i + 1].start : DAY_MIN;
        const off = isOff(s);
        const fan = isFan(s);
        const none = hasNoPreset(s);
        const sel = this._sel && this._sel.climate === climate && this._sel.day === d && this._sel.idx === i;
        const cls = ['seg', sel ? 'sel' : '', i === 0 ? 'first' : '', i === segs.length - 1 ? 'last' : '',
          editable && i > 0 && i < segs.length - 1 ? 'movable' : '', off ? 'off' : '', fan ? 'fan' : '',
          s.settings ? 'marked' : '', none || slotMode(s) === 'heat_cool' ? 'word' : ''].join(' ');
        // An off slot is grey; a fan-only, a dry and an auto slot have Home Assistant's color of
        // their HVAC mode; a cooling slot its preset's cool color, a heat/cool slot both colors.
        // The title names the slot, its HVAC mode, and the fan and the vanes it sets
        const background = off ? `background:${OFF_COLOR}` : fan ? '' : none ? hvacSlotStyle(slotMode(s)) : `background:${slotColor(this._preset(s.preset), s)}`;
        const mode = none || !slotMode(s) ? '' : modeName(this._loc, slotMode(s));
        const air = settingsText(this._hass, climate, this._loc, s.settings);
        const what = [this._slotLabel(s), mode, air].filter(Boolean).join(' · ');
        const label = `${this._name(climate)} · ${this._loc.time(s.start)} → ${this._loc.time(end)} · ${what}`;
        return `<div class="${cls}" data-idx="${i}" style="left:${pct(s.start)}%;width:${pct(end - s.start)}%;${background}" title="${esc(label)}${esc(this._measuredText(climate, d, s.start, end))}" aria-label="${esc(label)}">${this._segInner(s.start, end, s)}</div>`;
      })
      .join('');
    const handles = !editable ? '' : segs
      .slice(1)
      .map((s, j) => `<div class="handle${sameSlot(segs[j], s) ? ' same' : ''}" data-idx="${j + 1}" style="left:${pct(s.start)}%"><span class="tip">${this._loc.time(s.start)}</span></div>`)
      .join('');
    const unscheduled = this._unscheduled(climate) ? ' unscheduled' : '';
    const paused = this._source().paused(climate);
    const now = this._nowHtml(climate, showNow);
    // The day copied last stands out, in whatever card it was copied (the copy is shared)
    const clip = this._clip;
    const cs = clip && clip.src;
    const isSrc = cs && cs.climate === climate && cs.schedule === this._schedule && days.includes(cs.day);
    const history = this._historyHtml(climate, d);
    const zoom = this._isZoomed(climate, d) ? ' zoom' : '';
    // A schedule with layers: a row is only shown (the layers that apply over it) until opened
    const open = this._isOpen(climate, d);
    const locked = this._layered() && !open ? ' locked' : '';
    const stack = open ? [] : this._layerStack(climate, d);
    const layers = stackHtml(stack, (id) => this._preset(id), this._loc);
    return `<div class="bar${isSrc ? ' clipsrc' : ''}${editable ? '' : ' ro'}${zoom}${paused ? ' paused' : ''}${unscheduled}${locked}"${stackStyle(stack)} data-climate="${esc(climate)}" data-day="${d}">${segHtml}${handles}${layers}${history}${this._overrideHtml(climate, days)}${now}</div>`;
  }

  // The line of the current time, on a row of today (not for a paused thermostat)
  _nowHtml(climate, showNow) {
    return showNow && !this._source().paused(climate) ? `<div class="now" style="left:${pct(nowMin())}%"></div>` : '';
  }

  // The rows of an open row's layers: one per layer of the schedule, top first, its blocks
  // editable
  _layerRowsHtml(climate, d, showNow) {
    const src = this._source();
    const active = this._schedule === this._activeSchedule();
    const applying = src.layersApplying();
    // From the weakest to the one that wins: each row overrides the rows above it
    const rows = [...src.layers(this._schedule)].reverse().map((layer) => {
      const state = !layer.enabled ? 'off' : active && applying.includes(layer.id) ? '' : 'idle';
      const blocks = this._layerBlocks(climate, layer.id, d);
      const sel = this._lsel;
      const blockHtml = blocks.map((b, i) => {
        const p = this._preset(b.preset);
        const on = sel && sel.climate === climate && sel.layer === layer.id && sel.day === d && sel.idx === i;
        return `<div class="lblock${on ? ' sel' : ''}" data-idx="${i}" style="left:${pct(b.start)}%;width:${pct(b.end - b.start)}%;background:${p.color}" title="${esc(`${layer.name} · ${this._loc.time(b.start)} → ${this._loc.time(b.end)} · ${p.name}`)}"></div>`
          + `<div class="lhandle" data-idx="${i}" data-edge="start" style="left:${pct(b.start)}%"><span class="tip">${this._loc.time(b.start)}</span></div>`
          + `<div class="lhandle" data-idx="${i}" data-edge="end" style="left:${pct(b.end)}%"><span class="tip">${this._loc.time(b.end)}</span></div>`;
      }).join('');
      return `<div class="sub layer-sub"><span class="tree"></span>
        <div class="name lname ${state}" title="${esc(layerTitle(layer))}">${esc(layer.name)}${this._nameSizer()}</div>
        <div class="lbar" data-climate="${esc(climate)}" data-day="${d}" data-layer="${esc(layer.id)}">${blockHtml}${this._nowHtml(climate, showNow)}</div>
        <span></span></div>`;
    }).join('');
    return rows;
  }

  // The layers that apply now with something on a thermostat's day, with the edits not saved yet
  // (only in the active schedule's tab: the layers of another schedule do not apply)
  _layerStack(climate, day) {
    const src = this._source();
    const blocksOf = (layer) => this._layerBlocks(climate, layer.id, day);
    const active = this._schedule === this._activeSchedule();
    if (!this._layersAll) return active ? applyingStack(src, this._schedule, blocksOf) : [];
    // All of them, from the lowest: those that do not apply now dimmed
    const applying = active ? src.layersApplying() : [];
    return [...src.layers(this._schedule)].reverse()
      .map((layer) => ({ layer, blocks: blocksOf(layer), state: !layer.enabled ? 'off' : applying.includes(layer.id) ? '' : 'idle' }))
      .filter(({ blocks }) => blocks.length);
  }

  // Override drawn over the schedule (only in the active schedule's tab), on a row of days
  _overrideHtml(climate, days) {
    if (this._schedule !== this._activeSchedule()) return '';
    const d = this._overrides()[climate];
    const piece = rowPiece(this._overridePieces(climate), days);
    if (!d || !piece) return '';
    const end = parseDate(d.end);
    const endHM = this._loc.time(minutesOf(end));
    const src = this._source();
    // One format, inside the block or next to it: the icon of its HVAC mode, an arrow, its end
    // ("⏱ ⏻ → 17:00"), with the day when the end is not today ("→ sat. 08:00"). The tooltip is
    // a sentence: "Cool · Comfort 25° until 23:00, then Heat · Eco"
    const now = new Date();
    const away = Math.round((new Date(end.getFullYear(), end.getMonth(), end.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    const dated = away !== 0;
    const day = !dated ? '' : `${away >= 7 || away < 0 ? this._loc.dateShort(end) : this._loc.dayShort(end)} `;
    const mode = (d.target || {}).hvac_mode || overrideNamedMode(d, src, climate, this._hass);
    const what = `${hvacIcon(mode)} → ${esc(day)}${endHM}`;
    const sentence = `${overrideSummary(d, src, climate, this._loc, this._hass)} ${overrideUntilText(d, src, climate, this._loc, this._hass)}`;
    const sel = this._overrideSel && this._overrideSel.climate === climate && this._overrideSel.day === piece.day;
    // The label inside the block. A block narrower than its label (the stylesheet measures it)
    // keeps "⏱" alone; where the override ends, the label goes next to the block instead, as a
    // tag, on the side with room (_placeTags). A phone has no tooltip
    return `<div class="override${sel ? ' sel' : ''}${piece.isLast ? ' last' : ''}${dated ? ' dated' : ''}" data-climate="${esc(climate)}" data-day="${piece.day}"
        style="left:${pct(piece.start)}%;width:${pct(piece.end - piece.start)}%" title="${esc(this._loc.t('temporarySetpointTitle', { label: sentence }))}">
      <span class="override-label">⏱<span class="rest">${what}</span></span>
      ${piece.isLast ? `<span class="override-tag${piece.end > DAY_MIN * 0.6 ? ' before' : ''}">⏱${what}</span>` : ''}
      ${piece.isLast ? `<div class="override-handle" title="${esc(this._loc.t('dragToChangeEnd'))}"><span class="tip">${endHM}</span></div>` : ''}
    </div>`;
  }

  // A row of days (in display order), drawn and edited through its first day
  _dayHtml(days, showNow) {
    const d = days[0];
    const multi = this._shown.length > 1;
    // A schedule with layers: each thermostat's row opens (chevron, or a tap on it) on its layers
    const layered = this._layered();
    const subs = this._shown
      .map((climate) => {
        const segs = this._week(climate)[d];
        const m = this._menu;
        const open = m && m.climate === climate && m.day === d;
        const opened = this._isOpen(climate, d);
        const chevron = layered ? `<button class="chev${opened ? ' open' : ''}" data-act="toggle-row" data-climate="${esc(climate)}" data-day="${d}" title="${esc(this._loc.t(opened ? 'closeRow' : 'openRow'))}" aria-expanded="${opened}">${ICON_DOWN}</button>` : '';
        const named = multi || layered;
        const sub = `<div class="sub">
          ${chevron}${named ? `<div class="name" title="${esc(this._loc.t('open', { name: this._name(climate) }))}">${this._moreInfoLink(climate)}${this._nameSizer()}</div>` : ''}
          ${this._barHtml(climate, segs, days, showNow)}
          ${this._hasMenu(climate, d)
    ? `<button class="ibtn${open ? ' open' : ''}" data-act="menu" data-climate="${esc(climate)}" data-day="${d}" title="${esc(this._loc.t('copyPaste'))}">${ICON_MORE}</button>`
    : `<button class="ibtn none" data-act="menu" data-climate="${esc(climate)}" data-day="${d}" disabled aria-hidden="true" tabindex="-1">${ICON_MORE}</button>`}
        </div>`;
        return opened ? `<div class="opened">${sub}${this._layerRowsHtml(climate, d, showNow)}</div>` : sub;
      })
      .join('');
    // Today stands out, except in a week of an inactive schedule stacked under the active one's
    // (a thermostat's page, `week_only`): the active week marks it already
    const today = days.includes(todayIdx()) && (!this._config.week_only || this._schedule === this._activeSchedule());
    return `<div class="dgroup${today ? ' today' : ''}">
      <div class="day" data-day="${d}">${esc(this._loc.daysLabel(days))}</div>
      <div class="subs${layered ? ' layered' : ''}">${subs}</div>
    </div>`;
  }

  // A notice per thermostat of the configuration renamed in Home Assistant
  _renamedNotesHtml() {
    const src = this._source();
    return this._configured.map((t) => [t.entity, renamedTo(this._hass, src, t.entity)]).filter(([, to]) => to)
      .map(([former, entity]) => `<div class="paused-note renamed-note"><span>${esc(this._loc.t('renamedNote', { former, entity }))}</span></div>`)
      .join('');
  }

  // A notice per paused thermostat shown, with a button to resume it (anyone who may control the
  // thermostat, as with its Control switch)
  _pausedNotesHtml() {
    const src = this._source();
    return this._shown.filter((climate) => src.paused(climate)).map((climate) => `<div class="paused-note">
        <span>${withHtml(this._loc.t('pausedNote', { name: LINK_TOKEN }), this._moreInfoLink(climate))}</span>
        <button class="btn" data-act="resume" data-climate="${esc(climate)}">${esc(this._loc.t('resumeShort'))}</button>
      </div>`).join('');
  }

  // A thermostat of the card that Chauffage does not schedule: the card draws a new schedule's
  // week for it, and editing that week schedules it
  _unscheduledNotesHtml() {
    const src = this._source();
    if (!src.ready) return '';
    // Scheduling a thermostat is setting up (canSetUp): with Plan, its week stays read-only
    const key = src.editable ? 'unscheduledNote' : 'unscheduledNoteReadOnly';
    return this._shown.filter((climate) => this._unscheduled(climate)).map((climate) => `<div class="paused-note unscheduled-note">
        <span>${withHtml(this._loc.t(key, { name: LINK_TOKEN }), this._moreInfoLink(climate))}</span></div>`).join('');
  }

  _unscheduled(climate) {
    const src = this._source();
    return src.ready && !!this._hass.states[climate] && !src.scheduled().includes(climate);
  }

  // The user may edit this thermostat's weeks (#99): Plan (canPlan), and Set up (canSetUp) for a
  // thermostat Chauffage does not schedule yet, which its first save schedules
  _mayEdit(climate) {
    const src = this._source();
    return src.plannable && (src.editable || !this._unscheduled(climate));
  }

  // The weeks edited can be saved: the access level may have dropped since (U31)
  _maySave() {
    const now = this._serialized();
    const loaded = this._loadedWeeks || {};
    return Object.keys(now).filter((c) => now[c] !== loaded[c]).every((c) => this._mayEdit(c));
  }

  // Renders, then runs a change of the integration; its error, if any, is shown
  async _call(change) {
    this._render();
    try {
      await change(this._source());
    } catch (e) {
      this._msg = errorText(this._loc.t, e);
      this._render();
    }
  }

  _setPaused(climate, paused) {
    return this._call((src) => src.setPaused(climate, paused));
  }

  _menuHtml() {
    const m = this._menu;
    if (!m) return '';
    const ref = `data-climate="${esc(m.climate)}" data-day="${m.day}"`;
    const item = (act, label, icon = '', disabled = false) =>
      `<button class="mi" data-act="${act}" ${ref} ${disabled ? 'disabled' : ''}>${icon}<span>${label}</span></button>`;
    const t = this._loc.t;
    const paste = this._clip ? `${esc(t('paste'))} <small>${esc(this._clip.label)}</small>` : esc(t('paste'));
    // What can be done with this day, and a temporary setpoint on today; pausing is in the
    // "Thermostats" view. The thermostat's name opens it.
    // Copying and pasting edit the weeks: canPlan (U9)
    const groups = this._mayEdit(m.climate) ? [
      item('copy-day', esc(t('copyDay')), ICON_COPY) + item('paste-day', paste, ICON_PASTE, !this._clip),
      item('fill-weekdays', esc(t('copyToWeekdays'))) + item('fill-weekend', esc(t('copyToWeekend')))
        + item('fill-all', esc(t('copyToAll'))) + (this._shown.length > 1 ? item('fill-others', esc(t('copyToOthers'))) : ''),
    ] : [];
    // The whole week of this thermostat, in the schedule shown: every slot to heat, or to cool
    if (groups.length && slotModesOf(this._hass, m.climate).length) {
      const all = (mode, key) => `<button class="mi" data-act="week-hvac" data-climate="${esc(m.climate)}" data-mode="${mode}">${hvacIcon(mode)}<span>${esc(t(key))}</span></button>`;
      groups.push(all('heat', 'weekAllHeat') + all('cool', 'weekAllCool'));
    }
    if (this._historyOf(m.climate, m.day)) groups.push(item('zoom', esc(t(this._isZoomed(m.climate, m.day) ? 'showSmaller' : 'showLarger')), ICON_ZOOM));
    if (this._mayOverride(m.climate, m.day)) groups.push(item('override-new', esc(t('newOverride'))));
    return `<div class="menu" style="top:${m.top}px;right:${m.right}px">
      <div class="mh">${this._moreInfoLink(m.climate)} · ${esc(this._rowLabel(m.day, 'long'))}</div>
      ${this._layered() && !this._isOpen(m.climate, m.day) ? `${item('edit-row', esc(t('editRow')))}${groups.length ? '<div class="sep"></div>' : ''}` : ''}
      ${groups.join('<div class="sep"></div>')}
    </div>`;
  }

  // A new override is set from today's row, on a thermostat that is not paused
  _mayOverride(climate, day) {
    return this._rowOf(day).includes(todayIdx()) && !this._source().paused(climate);
  }

  // A day's ⋮ has something to offer: with read-only weeks, the history or a new override only
  _hasMenu(climate, day) {
    return this._mayEdit(climate) || !!this._historyOf(climate, day) || this._mayOverride(climate, day);
  }

  // `top`: under the button or the pointer; `above` (optional): where the menu ends when it opens
  // upwards, because there is no room for it below in the window
  _openMenu(climate, day, top, right, above) {
    const m = this._menu;
    this._menu = m && m.climate === climate && m.day === day ? null : { climate, day, top, right };
    this._render();
    const menu = this._menu;
    if (!menu || above == null) return;
    // Measured once ha-card (a Lit component, rendered asynchronously) shows its content
    const place = () => {
      const el = this._menu === menu && this.shadowRoot.querySelector('.menu');
      if (!el || !el.offsetHeight) return false;
      const card = this.shadowRoot.querySelector('ha-card').getBoundingClientRect();
      const h = el.offsetHeight;
      if (card.top + top + h > window.innerHeight && card.top + above - h >= 0) {
        menu.top = above - h;
        el.style.top = `${menu.top}px`;
      }
      return true;
    };
    if (place()) return;
    const card = this.shadowRoot.querySelector('ha-card');
    const ready = card && card.updateComplete instanceof Promise ? card.updateComplete : Promise.resolve();
    ready.then(() => requestAnimationFrame(place));
  }

  _editorHtml() {
    const t = this._loc.t;
    // In the words of a mouse, or of a finger on a touch screen (CSS)
    // A thermostat's page stacks one card per schedule: it shows the hint once (`week_only`)
    // Not with read-only weeks (the access level): there is nothing to drag
    const hint = this._config.week_only || !this._shown.some((c) => this._mayEdit(c)) ? ''
      : `<div class="hint"><span class="mouse">${esc(t('hint'))}</span><span class="touch">${esc(t('hintTouch'))}</span></div>`;
    if (this._overrideSel) return hint + this._overrideEditorHtml();
    if (this._lsel) return hint + this._layerEditorHtml();
    if (!this._sel || !this._shown.includes(this._sel.climate)) { this._sel = null; return hint; }
    const { climate, day, idx } = this._sel;
    const segs = this._week(climate)[day];
    const s = segs && segs[idx] && slotOn(this._hass, climate, segs[idx]);
    if (!s) { this._sel = null; return hint; }
    // Popover, placed under the slot by _placeEditor() after rendering
    const last = idx === segs.length - 1;
    const end = last ? DAY_MIN : segs[idx + 1].start;
    const slot = `data-slot="${esc(JSON.stringify({ climate, day, idx }))}"`;
    const from = idx === 0 ? `<span class="fixed">${this._loc.time(0)}</span>`
      : timeField(`data-edge="start" ${slot}`, s.start, this._loc, this._config.step);
    const to = last ? `<span class="fixed">${this._loc.time(DAY_MIN)}</span>`
      : timeField(`data-edge="end" data-day-end ${slot}`, end, this._loc, this._config.step);
    // On a thermostat with more than one "on" HVAC mode, two rows (#91). First what the device
    // does: its HVAC modes. Then how warm: the presets that have a value for the HVAC mode
    // chosen, in its color; none for off, fan only, dry and auto. A heater has one row: Off,
    // then the presets
    const none = hasNoPreset(s);
    const target = none ? null : this._targetOf(climate, this._preset(s.preset));
    const off = isOff(s);
    const rows = hasModeRow(this._hass, climate);
    const mode = slotMode(s);
    const inMode = none || !mode ? defaultSetpointMode(this._hass, climate) : mode;
    const chips = rows && none ? '' : this._presets()
      .filter((l) => (!none && s.preset === l.id) || this._presetsIn(climate, inMode).includes(l.id))
      .map((l) => {
        const missing = !this._presetsIn(climate, inMode).includes(l.id);
        return `<button data-act="preset" data-preset="${esc(l.id)}" class="${!none && s.preset === l.id ? 'on' : ''}${missing ? ' unsupported' : ''}"${missing ? ` title="${esc(t('noPresetInMode'))}"` : ''} style="${chipStyle(l, none ? null : mode)}">${esc(l.name)}</button>`;
      }).join('');
    const disabled = SETPOINT_MODES.filter((m) => !this._presetsIn(climate, m).length);
    const modeRow = rows ? modeRowHtml(this._hass, climate, this._loc, none ? mode : inMode, 'slot-mode', disabled) : '';
    // One row: Off first; a fan-only, a dry or an auto slot pasted on this thermostat stays, marked
    const single = rows ? '' : `${offChipHtml(this._hass, climate, this._loc, 'slot-off', off)}${none && !off ? modeChipHtml(this._hass, climate, this._loc, mode, 'slot-mode', true) : ''}`;
    const presets = `${single}${chips}`;
    // The setpoint the slot will apply, with its number, as the preset's value gives it for the
    // slot's HVAC mode: a link to the presets page for an admin
    const setpoint = slotSetpointText(this._hass, climate, s, target, this._loc, {
      temperatureOf: (value) => this._presetTemperature(climate, value),
      coolTemperatureOf: (value) => this._coolPresetTemperature(climate, value),
    });
    // The link opens the presets tab on this thermostat's row
    const setpointLine = setpointLineHtml(setpoint, this._loc, isAdmin(this._hass) && !none ? `${panelPath('presets')}?thermostat=${encodeURIComponent(climate)}` : null);
    // With the history shown, what the slot measured: the slot's tooltip says it too, but a phone
    // shows no tooltip
    const measured = this._measuredText(climate, day, s.start, end).replace(/^ · /, '');
    // The fan and the vanes of an air conditioner, folded (lot 3): not on an off slot
    // In fan only and in dry, the fan speed is what there is to set: in sight, not folded
    const more = off ? '' : moreSettingsHtml(this._hass, climate, this._loc, s.settings, target, this._moreOpen, 'data-slot-setting',
      ['fan_only', 'dry'].includes(mode) ? ['fan_mode'] : []);
    return `${hint}<div class="editor">
      <div class="ed-head">
        <strong>${this._moreInfoLink(climate)} · ${esc(this._rowLabel(day, 'long'))}</strong>
        <span class="ed-times"><label>${esc(t('from'))} ${from}</label><label>${esc(t('to'))} ${to}</label></span>
        <button class="btn icon close" data-act="close" title="${esc(t('close'))}">✕</button>
      </div>
      <div class="ed-body">
        ${measured ? `<div class="ed-measured">${esc(measured)}</div>` : ''}
        ${modeRow}
        ${rows && !presets ? '' : `<div class="presets">${presets}</div>`}
        ${setpointLine}
        ${more}
      </div>
      <div class="ed-actions">
        <button class="btn" data-act="insert" ${end - s.start < 2 * this._config.step ? 'disabled' : ''}>${esc(t('insertSlot'))}</button>
        <button class="btn" data-act="delete" ${segs.length === 1 ? 'disabled' : ''}>${esc(t('delete'))}</button>
      </div>
    </div>`;
  }

  // Popover of a layer's block: its preset, or delete it (nothing is drawn there then)
  _layerEditorHtml() {
    const t = this._loc.t;
    const { climate, layer, day, idx } = this._lsel;
    const b = this._layerBlocks(climate, layer, day)[idx];
    const named = this._source().layers(this._schedule).find((l) => l.id === layer);
    if (!b || !named) { this._lsel = null; return ''; }
    const presets = this._presets()
      .map((l) => `<button data-act="layer-preset" data-preset="${esc(l.id)}" class="${b.preset === l.id ? 'on' : ''}" style="background:${l.color}">${esc(l.name)}</button>`)
      .join('');
    return `<div class="editor">
      <div class="ed-head">
        <strong>${esc(named.name)} · ${this._moreInfoLink(climate)} · ${esc(this._rowLabel(day, 'long'))}</strong>
        <span>${this._loc.time(b.start)} → ${this._loc.time(b.end)}</span>
        <button class="btn icon close" data-act="layer-close" title="${esc(t('close'))}">✕</button>
      </div>
      <div class="presets">${presets}</div>
      <div class="ed-actions"><button class="btn" data-act="layer-delete">${esc(t('delete'))}</button></div>
    </div>`;
  }

  _overrideEditorHtml() {
    const { climate, create } = this._overrideSel;
    const d = this._overrides()[climate];
    // Without an override: closed (it ended), unless opened to set one (today's row menu)
    if ((!d && !create) || !this._shown.includes(climate)) { this._overrideSel = null; return ''; }
    const t = this._loc.t;
    // In the order of the more-info block: what it is, then what changes it (overrideBodyHtml),
    // and Resume the schedule
    return `<div class="editor override-ed">
      <div class="ed-head">
        <strong>${this._moreInfoLink(climate)} · ${esc(t('temporarySetpoint'))}</strong>
        ${d ? `<span class="override-value">${esc(overrideSummary(d, this._source(), climate, this._loc, this._hass))}</span>` : ''}
        <button class="btn icon close" data-act="override-close" title="${esc(t('close'))}">✕</button>
      </div>
      <div class="ed-body">${overrideBodyHtml(d, this._source(), climate, this._hass, this._loc, { step: this._config.step, line: 'ed-head', actions: 'ed-actions start', endLoc: fullNames(this._loc, this._hass, climate) })}</div>
      ${d ? `<div class="ed-actions"><button class="btn danger" data-act="override-del">${esc(t('resume'))}</button></div>` : ''}
    </div>`;
  }

  // ha-card (a Lit component) renders asynchronously: until its <slot> is rendered, its
  // content has no position. Wait for its rendering to complete before measuring.
  _schedulePlaceEditor() {
    const card = this.shadowRoot.querySelector('ha-card');
    if (!card || !this.shadowRoot.querySelector('.editor')) return;
    const token = (this._placeToken = (this._placeToken || 0) + 1);
    const ready = card.updateComplete instanceof Promise ? card.updateComplete : Promise.resolve();
    ready.then(() => {
      let tries = 0;
      const attempt = () => {
        if (token !== this._placeToken) return; // a more recent render took over
        if (this._placeEditor() || ++tries > 10) return;
        requestAnimationFrame(attempt);
      };
      requestAnimationFrame(attempt);
    });
  }

  // The tag of each short override, on the side where it covers no slot's label (tagSide). Once
  // ha-card shows its content: before that, nothing has a width
  _placeTags() {
    // Every tag is measured before any is moved: the browser lays the card out once
    const sides = [];
    for (const tag of this.shadowRoot.querySelectorAll('.override-tag')) {
      const bar = tag.closest('.bar');
      const width = tag.getBoundingClientRect().width;
      if (!bar || !width) continue; // not shown: its label fits in the block
      const labels = [...bar.querySelectorAll('.seg .t, .seg .l')]
        .filter((el) => el.textContent && getComputedStyle(el).visibility !== 'hidden')
        .map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0);
      sides.push([tag, tagSide({ width }, tag.parentElement.getBoundingClientRect(), bar.getBoundingClientRect(), labels)]);
    }
    for (const [tag, side] of sides) tag.className = `override-tag${side ? ` ${side}` : ''}`;
  }

  _schedulePlaceTags() {
    const card = this.shadowRoot.querySelector('ha-card');
    if (!card || !this.shadowRoot.querySelector('.override-tag')) return;
    const ready = card.updateComplete instanceof Promise ? card.updateComplete : Promise.resolve();
    ready.then(() => requestAnimationFrame(() => this._placeTags()));
  }

  // The presets table scrolled back to where it was before a redraw, and its cues: a fade on the
  // side with more columns to see. Again once ha-card (a Lit component, rendered asynchronously)
  // shows its content: before that, the table has no width to scroll
  _keepTable() {
    const set = () => {
      const wrap = this.shadowRoot.querySelector('.table-wrap');
      if (!wrap) return;
      if (this._tableLeft) wrap.scrollLeft = this._tableLeft;
      this._tableCue();
    };
    set();
    const card = this.shadowRoot.querySelector('ha-card');
    if (card && card.updateComplete instanceof Promise) card.updateComplete.then(set);
  }

  _tableCue() {
    const wrap = this.shadowRoot.querySelector('.table-wrap');
    if (!wrap) return;
    const more = wrap.scrollWidth - wrap.clientWidth - wrap.scrollLeft;
    wrap.parentElement.classList.toggle('more-left', wrap.scrollLeft > 4);
    wrap.parentElement.classList.toggle('more-right', more > 4);
  }

  // Places the popover under the selected slot / override / preset cell (or above it when there
  // is no room). Returns false if the layout is not ready yet.
  _placeEditor() {
    const root = this.shadowRoot;
    // The table first: the popover points at the cell where the table is scrolled
    const table = root.querySelector('.table-wrap');
    if (table && this._tableLeft) table.scrollLeft = this._tableLeft;
    const ed = root.querySelector('.editor');
    // A temporary setpoint being set (no override yet): under "now" on the thermostat's row today
    const sel = this._overrideSel;
    const now = sel && sel.create && root.querySelector(`.bar[data-climate="${sel.climate}"][data-day="${this._rowOf(todayIdx())[0]}"] .now`);
    const seg = root.querySelector('.override.sel, .seg.sel, .lblock.sel, .cell.on, .pv-add.on') || now;
    if (!ed || !seg) return true;
    const card = root.querySelector('ha-card').getBoundingClientRect();
    // A slot is clipped to its row (the popover goes under the row); a cell to the table, which
    // may scroll sideways (the popover goes under the cell); the button adding a preset: under it
    const isCell = seg.classList.contains('cell') || seg.classList.contains('pv-add');
    const bar = (isCell ? seg.closest('.table-wrap') || seg.parentElement : seg.parentElement).getBoundingClientRect();
    if (!card.width || !bar.width) return false;
    const sr = seg.getBoundingClientRect();
    const row = isCell ? sr : bar;
    // On a narrow card (a phone), the popover takes the card's width: centred, whatever it holds
    ed.style.width = card.width <= 516 ? `${card.width - 16}px` : '';
    ed.classList.toggle('narrow', card.width <= 516); // its HVAC modes in three columns
    ed.style.maxHeight = ''; // its whole height first
    const w = ed.offsetWidth;
    const h = ed.offsetHeight;
    // The popover is placed from inside the card's border: centred between its two borders
    const border = root.querySelector('ha-card').clientLeft || 0;
    const cx = (Math.max(sr.left, bar.left) + Math.min(sr.right, bar.right)) / 2 - card.left;
    const left = Math.max(8, Math.min(card.width - w - 8, cx - w / 2)) - border;
    let top = row.bottom - card.top + 9;
    let above = false;
    // The popover goes over the save bar, but stays in the window, under Home Assistant's top bar
    const topBar = parseFloat(getComputedStyle(this).getPropertyValue('--header-height')) || 0;
    let max = 0;
    if (row.bottom + 9 + h > window.innerHeight) {
      const roomBelow = window.innerHeight - row.bottom - 9 - 8;
      const roomAbove = row.top - 9 - 8 - topBar;
      // No room on either side: it takes the larger one, and its body scrolls
      if (row.top - 9 - h <= topBar) max = Math.max(roomBelow, roomAbove);
      if (max !== roomBelow) {
        top = row.top - card.top - (max || h) - 9;
        above = true;
      }
    }
    ed.style.maxHeight = max ? `${max}px` : '';
    // A redraw (a preset tapped, Home Assistant's new data) keeps where the body was scrolled
    const kept = this._bodyScroll;
    this._bodyScroll = null;
    this._placedKey = this._editorKey();
    const body = ed.querySelector('.ed-body');
    if (kept && body && kept.key === this._placedKey) body.scrollTop = kept.top;
    ed.style.left = `${left}px`;
    ed.style.top = `${top}px`;
    ed.style.setProperty('--caret', `${Math.max(14, Math.min(w - 14, cx - left))}px`);
    ed.classList.toggle('above', above);
    ed.classList.add('placed');
    return true;
  }

  // Which popover is open: a slot, an override or a preset's value
  _editorKey() {
    const cell = this._cell && [this._cell.kind, this._cell.preset, this._cell.climate];
    return JSON.stringify([this._sel, this._overrideSel && this._overrideSel.climate, cell]);
  }

  // Redraws the card, keeping a schedule name being typed in a menu, and the caret of a rule's
  // template being typed (the card is redrawn every 30 s during an override, or when Home
  // Assistant sends new data)
  _render() {
    // Not while a layer or one of its blocks is dragged: the redraw would take its handle away
    const dragged = this._layerDrag || this._ldrag;
    if (dragged) { dragged.redraw = true; return; }
    // Not while a time is typed: the redraw would take its field away
    if (focusedField(this.shadowRoot, 'input.time')) { this._redrawLater = true; return; }
    const input = this.shadowRoot.querySelector('.sched-menu input[data-sched-name]');
    const typing = input && { value: input.value, focused: this.shadowRoot.activeElement === input };
    const area = focusedField(this.shadowRoot, '[data-rule-template], [data-layer-condition], [data-layer-name]');
    const caret = area && { selector: area.hasAttribute('data-rule-template')
      ? `textarea[data-rule-template="${area.dataset.ruleTemplate}"]`
      : area.hasAttribute('data-layer-name') ? 'input[data-layer-name]' : 'textarea[data-layer-condition]',
    start: area.selectionStart, end: area.selectionEnd };
    const field = focusedField(this.shadowRoot, OVERRIDE_TEMPERATURE);
    const temperature = field ? field.value : null;
    const tabs = this.shadowRoot.querySelector('.tabs-scroll');
    const tabsLeft = tabs ? tabs.scrollLeft : 0;
    // The presets table keeps where it was scrolled sideways: a tap on a cell redraws it
    const table = this.shadowRoot.querySelector('.table-wrap');
    if (table) this._tableLeft = table.scrollLeft;
    // A popover's body scrolled: put back by _placeEditor(), if the same popover is still open
    const body = this.shadowRoot.querySelector('.editor .ed-body');
    this._bodyScroll = body && body.scrollTop ? { key: this._placedKey, top: body.scrollTop } : null;
    this._draw();
    this._keepTable();
    this._showTargetRow();
    this._cellCoolNote(); // what the default gives when cooling, in a cell popover just opened
    this._tabsWait = false;
    this._placeTabs(tabsLeft);
    if (typing) this._restoreSchedName(typing.value, typing.focused);
    if (caret) this._restoreCaret(caret);
    if (temperature !== null) restoreTyped(this.shadowRoot, `.override-ed ${OVERRIDE_TEMPERATURE}`, temperature);
    this._syncPreview();
  }

  // Many schedules: the tabs scroll sideways. A redraw keeps where they were scrolled; another
  // schedule shown is scrolled into view
  _placeTabs(left) {
    const tabs = this.shadowRoot.querySelector('.tabs-scroll');
    if (!tabs) return;
    // ha-card (a Lit component) shows its content asynchronously: measured once more after it is
    // drawn, once per render (a hidden card has no width: no measuring on every frame)
    const card = this.shadowRoot.querySelector('ha-card');
    if (!tabs.clientWidth && card && card.updateComplete instanceof Promise && !this._tabsWait) {
      this._tabsWait = true;
      card.updateComplete.then(() => requestAnimationFrame(() => { if (this.isConnected) this._placeTabs(left); }));
      return;
    }
    tabs.scrollLeft = left;
    this._tabArrows();
    const on = tabs.querySelector('.tab.on');
    if (!on || this._tabsShown === this._schedule) return;
    this._tabsShown = this._schedule;
    const tool = on.nextElementSibling && on.nextElementSibling.matches('.tab-tool') ? on.nextElementSibling : on;
    const start = on.offsetLeft - tabs.offsetLeft;
    const end = tool.offsetLeft - tabs.offsetLeft + tool.offsetWidth;
    // Clear of the fades (32 px, and the arrow's room with a mouse), so its ⋮ is not dimmed
    const margin = 32 + (parseFloat(getComputedStyle(tabs.parentElement).getPropertyValue('--clear')) || 0);
    if (start - margin < tabs.scrollLeft) tabs.scrollLeft = Math.max(0, start - margin);
    else if (end + margin > tabs.scrollLeft + tabs.clientWidth) tabs.scrollLeft = end + margin - tabs.clientWidth;
    this._tabArrows();
  }

  // A fade and an arrow on each side where schedules are hidden
  _tabArrows() {
    const tabs = this.shadowRoot.querySelector('.tabs-scroll');
    if (!tabs) return;
    // Classes only: the arrows lie over the tabs, so showing them moves nothing
    tabs.parentElement.classList.toggle('more-left', tabs.scrollLeft > 1);
    tabs.parentElement.classList.toggle('more-right', tabs.scrollLeft + tabs.clientWidth < tabs.scrollWidth - 1);
  }

  // Focus and caret of a field being typed in, again once ha-card (a Lit component, rendered
  // asynchronously) shows its content, as for the schedule names below
  _restoreCaret({ selector, start, end }) {
    const focus = () => {
      const area = this.shadowRoot.querySelector(selector);
      if (!area) return;
      area.focus();
      area.setSelectionRange(start, end);
    };
    focus();
    const card = this.shadowRoot.querySelector('ha-card');
    if (card && card.updateComplete instanceof Promise) {
      card.updateComplete.then(() => { if (card.isConnected) focus(); });
    }
  }

  // The name field of the schedule menus: its text, and the focus
  _restoreSchedName(value, focus) {
    const selector = '.sched-menu input[data-sched-name]';
    if (focus) return restoreTyped(this.shadowRoot, selector, value);
    const input = this.shadowRoot.querySelector(selector);
    if (input && value != null) input.value = value;
  }

  _draw() {
    this._settle();
    if (!this._hass || !this._config) return;
    const tr = this._loc.t;
    const fill = (html, cls) => fillCard(this.shadowRoot, STYLE, html, `${cls || ''}${this._config.flat ? ' flat' : ''}`);
    const notice = sourceNotice(this._source());
    if (notice) {
      fill(noticeHtml(notice, tr));
      bindReload(this.shadowRoot, () => this._reloadPage());
      return;
    }
    if (this._view === 'presets' && this._source().ready) {
      fill(`${this._presetsViewHtml()}<div class="msg">${esc(this._msg)}</div>`);
      this._schedulePlaceEditor();
      return;
    }
    if (this._view === 'schedules' && this._source().ready) {
      fill(`${this._schedulesViewHtml()}<div class="msg">${esc(this._msg)}</div>`);
      return;
    }
    if (this._view === 'thermostats' && this._source().ready) {
      fill(`${this._thermostatsViewHtml()}<div class="msg">${esc(this._msg)}</div>`);
      return;
    }
    if (this._view === 'rules' && this._source().ready) {
      const msg = this._msg || (this._rulesDraft ? tr('unsaved') : '');
      fill(`${this._rulesViewHtml()}<div class="msg">${esc(msg)}</div>`);
      return;
    }
    if (!this._thermostats.length) {
      fill(this._renamedNotesHtml());
      return;
    }
    const src = this._source();
    const schedules = this._schedules();
    const active = this._activeSchedule();
    const today = todayIdx();
    this._renderedDay = today;
    const multi = this._shown.length > 1;
    const allShown = this._shown.length === this._thermostats.length;

    const chips = this._thermostats
      .map((t) => {
        const on = this._shown.includes(t.entity);
        const paused = src.paused(t.entity) ? ' paused' : '';
        return `<button class="chip${on ? ' on' : ''}${paused}" data-climate="${esc(t.entity)}">${esc(this._name(t.entity))} <span class="live">${esc(this._chipMark(t.entity))}</span><span class="chip-open" data-more-info="${esc(t.entity)}" title="${esc(tr('openThermostat'))}">${ICON_OPEN}</span></button>`;
      })
      .join('');
    // The schedules' ⋮ and + edit the schedules: canPlan
    const plannable = src.plannable;
    // On a schedule's sheet (schedule_tabs: 'one'): its tab alone, with its menu, and no new schedule
    const one = this._config.schedule_tabs === 'one';
    // A week of a thermostat's page: the week alone (`week_only`)
    const weekOnly = !!this._config.week_only;
    const tabs = (one ? schedules.filter((m) => m === this._schedule) : schedules)
      .map((m) => { const icon = src.scheduleIcon(m); return `<button class="tab${m === this._schedule ? ' on' : ''}" data-schedule="${esc(m)}">${m === active ? `<span class="dot" title="${esc(tr('activeSchedule'))}"></span>` : ''}${icon ? `<ha-icon class="tab-icon" icon="${esc(icon)}"></ha-icon>` : ''}<span class="tab-name">${esc(this._scheduleName(m))}</span></button>${
        plannable && m === this._schedule ? `<button class="tab-tool" data-act="schedule-menu" title="${esc(tr('scheduleMenu'))}">⋮</button>` : ''}`; })
      .join('');
    // Arrows on the sides of the tabs, shown when schedules are hidden on that side (_tabArrows)
    const tabsArrow = (side) => `<button class="tab-arrow" data-tabs-scroll="${side}"
      title="${esc(tr(side === 'left' ? 'tabsLeft' : 'tabsRight'))}" aria-label="${esc(tr(side === 'left' ? 'tabsLeft' : 'tabsRight'))}"><ha-icon icon="mdi:chevron-${side}"></ha-icon></button>`;
    // Out of the tabs' scrolling area: the "+" stays in place however many schedules there are
    const newTab = plannable && !one ? `<button class="tab-tool" data-act="schedule-new" title="${esc(tr('newSchedule'))}">+</button>` : '';
    const ticks = [0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => `<span${h % 6 ? ' class="minor"' : ''} style="left:${(h / 24) * 100}%">${this._loc.tick(h)}</span>`).join('');
    // Days in the order of the user's first weekday (data stays Monday-based)
    this._layoutRows();
    const days = this._rows.map((r) => this._dayHtml(r, r.includes(today) && this._schedule === active)).join('');
    // The column of the days fits the longest label (on two lines at most)
    const dayWidth = Math.min(72, Math.max(36, ...this._rows.map((r) => this._loc.daysLabel(r).length * 8 + 4)));

    const focus = this._focusClimate();
    const st = this._hass.states[focus];
    // What each preset means for the focused thermostat (see _presetTemperature), then where to
    // set the presets
    const panelOpen = this._panelOpenHtml();
    // Its heat color, then its cool color when a shown thermostat cools: each swatch then has
    // its mark, a flame or a snowflake. No heat color when every thermostat shown only cools.
    // Then its values on the thermostat shown alone: "Comfort 20° · ❄ 24°"
    const showsCool = this._showsCool();
    const showsHeat = this._shown.some((c) => !coolsOnly(this._hass, c));
    const single = !multi && !!st;
    const legendOff = this._legendOffHtml();
    const legend = this._presets()
      .map((l) => {
        // Only what the thermostats shown can use: a preset with no value on any of them is
        // left out, and each of its colors shows only if a week shown can have it
        const usable = this._legendModes(l);
        if (!usable.size) return '';
        const target = this._targetOf(focus, l);
        const t = single && !coolsOnly(this._hass, focus) ? this._presetTemperature(focus, target) : null;
        const c = single && listsMode(this._hass, focus, 'cool') ? this._coolPresetTemperature(focus, target) : null;
        const hint = !multi && ('preset_mode' in target || 'cool_preset_mode' in target) && t == null && c == null && !coolsOnly(this._hass, focus) ? ` ${tr('presetHint')}` : '';
        const heat = showsHeat && usable.has('heat') ? `<i class="heat${showsCool ? ' mk' : ''}" style="background:${l.color}"${showsCool ? ` title="${esc(tr('slotHeat'))}"` : ''}>${showsCool ? hvacIcon('heat') : ''}</i>` : '';
        const cool = showsCool && usable.has('cool') ? `<i class="cool mk" style="background:${coolColor(l)}" title="${esc(tr('slotCool'))}">${hvacIcon('cool')}</i>` : '';
        if (!heat && !cool) return '';
        const values = [t != null ? `${this._loc.number(t)}°` : '', c != null ? `${t != null ? `<span class="cv">${hvacIcon('cool')}</span>` : ''}${this._loc.number(c)}°` : '']
          .filter(Boolean).join(' · ');
        return `<span>${heat}${cool}${esc(l.name)}${values ? ` ${values}` : esc(hint)}</span>`;
      })
      .join('') + this._legendHeatCoolHtml() + legendOff + this._settingsLinkHtml();
    // Copying the week of the thermostat shown to another thermostat or schedule: a menu, as the
    // day's ⋮, opening upwards from the foot of the card
    // Weeks edited, then the access level dropped (U31): kept until Cancel, but not saved
    const maySave = !this._dirty || (plannable && this._maySave());
    const cw = this._copyWeekMenu;
    const copyWeekMenu = !cw ? '' : `<div class="menu copyweek-menu" style="${cw.top != null ? `top:${cw.top}px` : `bottom:${cw.bottom}px`};right:${cw.right}px;max-height:${Math.max(120, cw.maxHeight)}px">${
      this._thermostats.filter((t) => this._mayEdit(t.entity)).map((t) => {
        const items = schedules
          .filter((m) => !(t.entity === focus && m === this._schedule))
          .map((m) => `<button class="mi" data-act="copy-week" data-climate="${esc(t.entity)}" data-schedule="${esc(m)}"><span>${esc(this._scheduleName(m))}</span></button>`)
          .join('');
        return items ? `<div class="mh">${esc(this._name(t.entity))}</div>${items}` : '';
      }).join('')}</div>`;

    fill(`
        
        ${weekOnly ? '' : `<div class="chips${panelOpen ? ' with-open' : ''}">
          ${panelOpen}
          ${chips}
          <span class="chip-sep"></span>
          <button class="chip tool${this._multiSel ? ' on' : ''}" data-act="multi-sel" title="${esc(tr('multipleTitle'))}">${esc(tr('multiple'))}</button>
          <button class="chip tool${allShown ? ' on' : ''}" data-act="show-all" title="${esc(tr('allTitle'))}">${esc(tr('all'))}</button>
          <button class="chip tool${this._grouped() ? ' on' : ''}" data-act="group-days" title="${esc(tr('groupDaysTitle'))}">${esc(tr('groupDays'))}</button>
          ${this._layered() ? `<button class="chip tool${this._layersAll ? ' on' : ''}" data-act="layers-all" title="${esc(tr('allLayersTitle'))}">${esc(tr('allLayers'))}</button>` : ''}
          <button class="chip tool${this._history.shown ? ' on' : ''}${this._history.loading ? ' loading' : ''}" data-act="history" title="${esc(tr('historyTitle'))}">${esc(tr('history'))}</button>
        </div>`}
        ${this._renamedNotesHtml()}
        ${weekOnly ? '' : this._pausedNotesHtml()}
        ${this._unscheduledNotesHtml()}
        ${weekOnly ? '' : `${one ? '<div class="no-tabs"></div>' : `<div class="tabs"><div class="tabs-wrap"><div class="tabs-scroll">${tabs}</div>${tabsArrow('left')}${tabsArrow('right')}</div>${newTab}</div>`}
        ${this._schedMenuHtml()}
        ${this._scheduleBarHtml(active)}`}
        <div class="days" style="--day-w:${dayWidth}px">
          <div class="scale"><div></div>${multi ? `<div class="name">${this._nameSizer()}</div>` : ''}<div class="ticks">${ticks}</div><div></div></div>
          ${days}
        </div>
        ${this._menuHtml()}
        ${this._editorHtml()}
        ${weekOnly ? (legendOff ? `<div class="foot"><div class="legend">${legendOff}</div></div>` : '') : `<div class="foot">
          <div class="legend">${legend}</div>
          <div class="actions">
            ${plannable ? `<button class="btn copyweek${cw ? ' on' : ''}" data-act="copyweek-menu">${esc(tr('copyWeekTo', { name: this._name(focus) }))}</button>` : ''}
            ${copyWeekMenu}
          </div>
        </div>`}
        <div class="msg">${esc(maySave ? this._msg : tr('unauthorized'))}</div>
        ${this._dirty && !weekOnly ? `<div class="savebar">
          <span class="dirty">${esc(tr('unsaved'))}</span>
          <button class="btn" data-act="cancel">${esc(tr('cancel'))}</button>
          ${maySave ? `<button class="btn primary" data-act="save">${esc(tr('save'))}</button>` : ''}
        </div>` : ''}`,
      `${multi ? 'multi' : 'single'} h${Math.min(this._shown.length, 3)}${this._loc.hour12 ? ' h12' : ''}`);
    this._schedulePlaceEditor();
    this._schedulePlaceTags();
    // A week of a thermostat's page (`week_only`): the page's own bar saves it, so the
    // sheet hears when it has edits to save
    if (this._config.week_only && this._dirty !== this._dirtyTold) {
      this._dirtyTold = this._dirty;
      this.dispatchEvent(new CustomEvent('chauffage-dirty', { bubbles: true, composed: true }));
    }
  }

  // The same for a layer's row: its blocks, and the handles at their two ends
  _layoutLayerBar(bar, blocks) {
    bar.querySelectorAll('.lblock').forEach((el, i) => {
      el.style.left = `${pct(blocks[i].start)}%`;
      el.style.width = `${pct(blocks[i].end - blocks[i].start)}%`;
    });
    bar.querySelectorAll('.lhandle').forEach((el) => {
      const m = blocks[Number(el.dataset.idx)][el.dataset.edge];
      el.style.left = `${pct(m)}%`;
      el.querySelector('.tip').textContent = this._loc.time(m);
    });
  }

  // Visual update of a row while dragging (without recreating the captured handle)
  _layoutBar(bar, stored) {
    const segs = dayOn(this._hass, bar.dataset.climate, stored); // as they run on the thermostat
    bar.querySelectorAll('.seg').forEach((el, i) => {
      const s = segs[i];
      const end = i < segs.length - 1 ? segs[i + 1].start : DAY_MIN;
      el.style.left = `${pct(s.start)}%`;
      el.style.width = `${pct(end - s.start)}%`;
      el.innerHTML = this._segInner(s.start, end, s);
    });
    bar.querySelectorAll('.handle').forEach((el) => {
      const s = segs[Number(el.dataset.idx)];
      el.style.left = `${pct(s.start)}%`;
      el.querySelector('.tip').textContent = this._loc.time(s.start);
    });
  }

  _minuteAt(bar, clientX) {
    const r = bar.getBoundingClientRect();
    return Math.max(0, Math.min(DAY_MIN, ((clientX - r.left) / r.width) * DAY_MIN));
  }

  _saveShown() {
    if (this._isPreview()) return; // trying it in a preview does not change the dashboards
    try { localStorage.setItem(LS_KEY, JSON.stringify(this._shown)); } catch (e) { /* ignore */ }
  }

  // ---------- events ----------

  _bindEvents() {
    const root = this.shadowRoot;

    // The schedule tabs scroll natively (a finger, a trackpad, Shift + wheel): their fades and arrows
    // follow. An arrow scrolls by most of a width (the tab cut at the edge then shows whole), with
    // the browser's smooth scrolling, which stops when the user scrolls
    root.addEventListener('scroll', (e) => {
      if (!e.target.matches) return;
      if (e.target.matches('.tabs-scroll')) this._tabArrows();
      // The presets table scrolled sideways: kept across redraws, and its cues follow
      if (e.target.matches('.table-wrap')) { this._tableLeft = e.target.scrollLeft; this._tableCue(); }
    }, true);
    root.addEventListener('click', (e) => {
      const arrow = e.target.closest('[data-tabs-scroll]');
      const tabs = arrow && root.querySelector('.tabs-scroll');
      if (!tabs) return;
      e.stopPropagation();
      const left = (arrow.dataset.tabsScroll === 'left' ? -1 : 1) * Math.round(tabs.clientWidth * 0.8);
      if (typeof tabs.scrollBy === 'function') tabs.scrollBy({ left, behavior: 'smooth' });
      else tabs.scrollLeft += left; // no smooth scrolling (tests)
      this._tabArrows();
    }, true);

    // Readout of a day shown larger: under the mouse, or along a finger sliding on the bar
    root.addEventListener('pointerdown', (e) => {
      const bar = e.target.closest('.bar.zoom');
      if (bar && e.pointerType === 'touch' && !e.target.closest('.handle, .override-handle')) this._readTouch = true;
    }, true);
    root.addEventListener('pointermove', (e) => {
      const bar = e.target.closest('.bar.zoom');
      if (!bar || this._drag || this._overrideDrag) return;
      if (e.pointerType === 'touch' && !this._readTouch) return;
      this._showReadout(bar, e.clientX);
    }, true);
    const stopTouch = () => { this._readTouch = false; };
    root.addEventListener('pointerup', stopTouch, true);
    root.addEventListener('pointercancel', stopTouch, true);
    root.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch' && e.target.matches && e.target.matches('.bar.zoom')) this._hideReadout(e.target);
    }, true);

    root.addEventListener('pointerdown', (e) => {
      // Where the finger went down on a row: a tap on a handle opens the slot there. On a touch
      // screen the browser may move the click that follows to the centre of the handle
      if (e.target.closest('.bar')) this._downAt = { x: e.clientX, t: Date.now() };
      // End handle of an override
      const dh = e.target.closest('.override-handle');
      if (dh) {
        e.preventDefault();
        e.stopPropagation();
        dh.setPointerCapture(e.pointerId);
        dh.classList.add('drag');
        const el = dh.parentElement;
        const climate = el.dataset.climate;
        const piece = this._overridePieces(climate).find((p) => p.isLast);
        if (!piece) return;
        this._overrideDrag = { climate, piece, el, handle: dh, bar: el.parentElement, end: piece.end, moved: false };
        return;
      }
      // A whole slot (not the first nor the last of the day): by mouse any slot, by touch only
      // the selected one, so that a finger sliding over the week moves nothing
      const seg = e.target.closest('.bar > .seg');
      if (seg && seg.parentElement.classList.contains('locked')) return;
      if (seg) {
        const bar = seg.parentElement;
        const climate = bar.dataset.climate;
        const day = Number(bar.dataset.day);
        if (!this._mayEdit(climate)) return; // read-only weeks: nothing moves
        const idx = Number(seg.dataset.idx);
        const segs = this._week(climate)[day];
        if (idx < 1 || idx >= segs.length - 1) return;
        const sel = this._sel;
        const selected = sel && sel.climate === climate && sel.day === day && sel.idx === idx;
        if (e.pointerType === 'touch' && !selected) return;
        e.preventDefault();
        seg.setPointerCapture(e.pointerId);
        this._drag = {
          move: true, climate, day, idx, bar, el: seg, x0: e.clientX, y0: e.clientY, selected,
          touch: e.pointerType === 'touch', orig: segs.map((s) => s.start),
          start: segs[idx].start, length: segs[idx + 1].start - segs[idx].start, moved: false,
        };
        return;
      }
      const h = e.target.closest('.handle');
      if (!h || h.parentElement.classList.contains('locked') || !this._mayEdit(h.parentElement.dataset.climate)) return;
      e.preventDefault();
      h.setPointerCapture(e.pointerId);
      h.classList.add('drag');
      const bar = h.parentElement;
      const climate = bar.dataset.climate;
      const day = Number(bar.dataset.day);
      this._drag = {
        climate, day, idx: Number(h.dataset.idx), bar, el: h, moved: false, x0: e.clientX, y0: e.clientY,
        touch: e.pointerType === 'touch', orig: this._week(climate)[day].map((s) => s.start),
      };
    });

    root.addEventListener('pointermove', (e) => {
      const dd = this._overrideDrag;
      if (dd) {
        const step = this._config.step;
        const p = dd.piece;
        const isToday = p.d0.toDateString() === new Date().toDateString();
        const min = Math.max(p.start + step, isToday ? Math.ceil((nowMin() + 1) / step) * step : 0);
        const m = Math.max(min, Math.min(DAY_MIN, this._snap(this._minuteAt(dd.bar, e.clientX))));
        if (m !== dd.end) {
          dd.end = m;
          dd.moved = true;
          dd.el.style.width = `${pct(m - p.start)}%`;
          dd.handle.querySelector('.tip').textContent = this._loc.time(m);
          const label = dd.el.querySelector('.override-label');
          if (label) label.textContent = '⏱';
        }
        return;
      }
      const d = this._drag;
      if (!d) return;
      // A finger (#67): a mostly vertical swipe is a scroll, and moves nothing; a move needs a few
      // pixels sideways first, as a finger is not steady
      if (d.touch && !d.started) {
        const dx = Math.abs(e.clientX - d.x0);
        const dy = Math.abs((e.clientY || 0) - (d.y0 || 0));
        if (dy > dx && dy >= TOUCH_SLOP) { this._cancelDrag(); return; }
        if (dx < TOUCH_SLOP) return;
        d.started = true;
      }
      const step = this._config.step;
      const segs = this._week(d.climate)[d.day];
      if (d.move) {
        // A few pixels are still a click (opens the popover)
        if (!d.moved && Math.abs(e.clientX - d.x0) < 5) return;
        if (!d.moved) {
          d.moved = true;
          d.bar.querySelectorAll(`.handle[data-idx="${d.idx}"], .handle[data-idx="${d.idx + 1}"]`)
            .forEach((el) => el.classList.add('drag'));
        }
        const min = segs[d.idx - 1].start + step;
        const max = (d.idx + 2 < segs.length ? segs[d.idx + 2].start : DAY_MIN) - step - d.length;
        const delta = this._snap(this._minuteAt(d.bar, e.clientX) - this._minuteAt(d.bar, d.x0));
        const m = Math.max(min, Math.min(max, d.start + delta));
        if (m !== segs[d.idx].start) {
          segs[d.idx].start = m;
          segs[d.idx + 1].start = m + d.length;
          this._layoutBar(d.bar, segs);
        }
        return;
      }
      const min = segs[d.idx - 1].start + step;
      const max = (d.idx + 1 < segs.length ? segs[d.idx + 1].start : DAY_MIN) - step;
      const m = Math.max(min, Math.min(max, this._snap(this._minuteAt(d.bar, e.clientX))));
      if (m !== segs[d.idx].start) {
        segs[d.idx].start = m;
        d.moved = true;
        this._layoutBar(d.bar, segs);
      }
    });

    const endDrag = () => {
      const dd = this._overrideDrag;
      if (dd) {
        this._overrideDrag = null;
        this._overrideDragEnded = Date.now(); // prevents the following "click" from opening the popover
        if (dd.moved) this._setOverrideEnd(dd.climate, atMinutes(dd.piece.d0, dd.end, new Date()));
        else dd.handle.classList.remove('drag');
        return;
      }
      const d = this._drag;
      if (!d) return;
      this._drag = null;
      if (d.move) {
        if (!d.moved) return;
        this._lastClick = null; // the click that follows is neither a selection nor half a double click
        this._slotMoved = Date.now();
        // A selected slot stays selected (by touch, it can slide again); otherwise no popover
        if (!d.selected) this._sel = null;
        this._commit(d.climate, d.day, d.selected ? this._week(d.climate)[d.day][d.idx].start : null);
        return;
      }
      if (d.moved) {
        this._handleMoved = Date.now(); // the click that follows opens no slot
        this._commit(d.climate, d.day, null);
      } else d.el.classList.remove('drag');
    };
    root.addEventListener('pointerup', endDrag);
    // The browser took the gesture over (a scroll): the slots go back as they were (#67)
    root.addEventListener('pointercancel', () => {
      if (this._drag) this._cancelDrag();
      else endDrag();
    });

    // A layer's order on the Schedules page: dragged by its handle, or the arrow keys
    const clearDrop = () => root.querySelectorAll('.drop-before, .drop-after')
      .forEach((el) => el.classList.remove('drop-before', 'drop-after'));
    const endLayerDrag = (drop) => {
      const d = this._layerDrag;
      if (!d) return;
      this._layerDrag = null;
      clearDrop();
      d.row.classList.remove('dragging');
      // The rows are drawn from the last layer to the first
      if (drop && d.to !== d.from && this._moveLayer(d.schedule, d.layer, d.others.length - d.to)) return;
      if (d.redraw) this._render();
    };
    root.addEventListener('pointerdown', (e) => {
      const grip = e.target.closest('.layer-grip');
      if (!grip) return;
      e.preventDefault();
      if (grip.setPointerCapture && e.pointerId != null) grip.setPointerCapture(e.pointerId);
      const row = grip.closest('.layer-row');
      const { schedule, layer } = row.dataset;
      const rows = [...root.querySelectorAll('.layer-row')].filter((r) => r.dataset.schedule === schedule);
      const from = rows.indexOf(row);
      row.classList.add('dragging');
      this._layerDrag = { schedule, layer, row, others: rows.filter((r) => r !== row), from, to: from };
    });
    root.addEventListener('pointermove', (e) => {
      const d = this._layerDrag;
      if (!d) return;
      const below = d.others.findIndex((r) => {
        const box = r.getBoundingClientRect();
        return e.clientY < (box.top + box.bottom) / 2;
      });
      d.to = below < 0 ? d.others.length : below;
      clearDrop();
      if (d.to === d.from) return;
      if (d.to < d.others.length) d.others[d.to].classList.add('drop-before');
      else d.others[d.others.length - 1].classList.add('drop-after');
    });
    root.addEventListener('pointerup', () => endLayerDrag(true));
    root.addEventListener('pointercancel', () => endLayerDrag(false));
    root.addEventListener('keydown', (e) => {
      const grip = e.target.closest && e.target.closest('.layer-grip');
      if (!grip || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      const { schedule, layer } = grip.closest('.layer-row').dataset;
      const from = this._source().layers(schedule).findIndex((l) => l.id === layer);
      // A row higher up is a layer further down the stack
      this._moveLayer(schedule, layer, from + (e.key === 'ArrowUp' ? 1 : -1));
    });

    // A layer's block: its start or end dragged, never past the blocks around it
    root.addEventListener('pointerdown', (e) => {
      const h = e.target.closest('.lhandle');
      if (!h) return;
      e.preventDefault();
      const lbar = h.parentElement;
      const ref = { climate: lbar.dataset.climate, layer: lbar.dataset.layer, day: Number(lbar.dataset.day) };
      if (h.setPointerCapture && e.pointerId != null) h.setPointerCapture(e.pointerId);
      h.classList.add('drag');
      this._ldrag = { ...ref, idx: Number(h.dataset.idx), edge: h.dataset.edge, bar: lbar, moved: false };
    });
    root.addEventListener('pointermove', (e) => {
      const d = this._ldrag;
      if (!d) return;
      const step = this._config.step;
      const blocks = this._layerBlocks(d.climate, d.layer, d.day);
      const b = blocks[d.idx];
      const prev = blocks.filter((x) => x !== b && x.end <= b.start).reduce((max, x) => Math.max(max, x.end), 0);
      const next = blocks.filter((x) => x !== b && x.start >= b.end).reduce((min, x) => Math.min(min, x.start), DAY_MIN);
      const m = this._snap(this._minuteAt(d.bar, e.clientX));
      if (d.edge === 'start') b.start = Math.max(prev, Math.min(b.end - step, m));
      else b.end = Math.min(next, Math.max(b.start + step, m));
      d.moved = true;
      this._layoutLayerBar(d.bar, blocks);
    });
    root.addEventListener('pointerup', () => {
      const d = this._ldrag;
      if (!d) return;
      this._ldrag = null;
      this._layerMoved = Date.now();
      if (d.moved) this._layerCommit(d.climate, d.layer, d.day);
      else if (d.redraw) this._render();
    });
    // A double click (double tap) where a layer has nothing: a new block there
    root.addEventListener('dblclick', (e) => {
      const lbar = e.target.closest('.lbar');
      if (!lbar || e.target.closest('.lblock, .lhandle')) return;
      this._addLayerBlock(lbar.dataset.climate, lbar.dataset.layer, Number(lbar.dataset.day), this._minuteAt(lbar, e.clientX));
    });

    // Right click (or long press on Android) on a row: opens the menu at the pointer
    root.addEventListener('contextmenu', (e) => {
      const bar = e.target.closest('.bar');
      if (!bar) return;
      e.preventDefault();
      if (!this._hasMenu(bar.dataset.climate, Number(bar.dataset.day))) return;
      const card = root.querySelector('ha-card').getBoundingClientRect();
      this._menu = null;
      this._openMenu(bar.dataset.climate, Number(bar.dataset.day), e.clientY - card.top + 4, Math.max(8, card.right - e.clientX - 8), e.clientY - card.top - 4);
    });

    root.addEventListener('click', (e) => {
      // Schedule menu open: a click elsewhere only closes it
      if (this._schedEd && !e.target.closest('.sched-menu, [data-act="schedule-new"], [data-act="schedule-menu"]')) {
        this._schedEd = null;
        this._render();
        return;
      }
      // The menu to copy the week open: a click elsewhere only closes it
      if (this._copyWeekMenu && !e.target.closest('.copyweek-menu, [data-act="copyweek-menu"]')) {
        this._copyWeekMenu = null;
        this._render();
        return;
      }
      // A thermostat's menu open (Thermostats page): a click elsewhere only closes it
      if (this._thMore && !e.target.closest('.th-menu, [data-act="thermostat-more"]')) {
        this._thMore = null;
        this._forgetAsk = null;
        this._render();
        return;
      }
      // Menu open: a click elsewhere only closes it
      if (this._menu && !e.target.closest('.menu, [data-act="menu"]')) {
        this._menu = null;
        this._render();
        return;
      }
      // The settings, on top of the card: its popover stays open under them
      if (e.target.closest('[data-open-settings]')) {
        openSettings(this, this._hass);
        return;
      }
      // Link to an entity's more-info dialog (thermostat, schedule's switch, select…)
      const mi = e.target.closest('[data-more-info]');
      if (mi) {
        e.stopPropagation();
        this._sel = null;
        this._overrideSel = null;
        this._menu = null;
        this._schedEd = null;
        this._thMore = null;
        this._render();
        this._openMoreInfo(mi.dataset.moreInfo);
        return;
      }
      const device = e.target.closest('[data-device]');
      if (device) {
        this._sel = null;
        this._overrideSel = null;
        this._cell = null;
        this._thMore = null;
        openDevice(device.dataset.device);
        return;
      }
      // A page of the panel, or a dashboard's view: its address (not from a row's actions)
      const to = !inRowActions(e) && e.target.closest('[data-navigate]');
      if (to) {
        navigate(to.dataset.navigate);
        return;
      }
      // Preset cell popover open: a click outside the popover / cells closes it
      if (this._cell && !e.target.closest('.editor, [data-act="cell"]')) {
        this._cell = null;
        if (!e.target.closest('[data-act]')) { this._render(); return; }
      }
      // Popover open: a click outside the popover / slot closes it
      if ((this._sel || this._lsel || this._overrideSel) && !e.target.closest('.editor, .seg, .handle, .override, .lblock, .lhandle')) {
        this._sel = null;
        this._lsel = null;
        this._overrideSel = null;
        if (!e.target.closest('[data-act], .tab, .chip')) { this._render(); return; }
      }
      const dayName = e.target.closest('.day[data-day]');
      if (dayName && this._shown.length === 1 && this._historyOf(this._shown[0], Number(dayName.dataset.day))) {
        this._toggleZoom(this._shown[0], Number(dayName.dataset.day));
        return;
      }
      // A schedule's tab, or the active schedule's name in the bar: shows that schedule's weeks
      const tab = e.target.closest('.tab, [data-show-schedule]');
      if (tab) {
        this._schedule = tab.dataset.schedule || tab.dataset.showSchedule;
        this._schedEd = null;
        this._sel = null;
        this._overrideSel = null;
        this._render();
        return;
      }
      // Click on an override: opens its popover
      const override = e.target.closest('.override');
      if (override) {
        if (e.target.closest('.override-handle') || Date.now() - (this._overrideDragEnded || 0) < 300) return;
        this._sel = null;
        this._overrideSel = { climate: override.dataset.climate, day: Number(override.dataset.day) };
        this._render();
        return;
      }
      const chip = e.target.closest('.chip[data-climate]');
      if (chip) {
        const fresh = this._multiSel && this._multiFresh;
        this._multiFresh = false;
        this._toggleShown(chip.dataset.climate, !fresh && (this._multiSel || e.ctrlKey || e.metaKey || e.shiftKey));
        return;
      }
      const act = e.target.closest('[data-act]');
      if (act) { if (!act.disabled) this._action(act.dataset.act, act.dataset, act); return; }

      const drawn = e.target.closest('.layer-block');
      if (drawn) {
        this._expanded = { climate: drawn.parentElement.dataset.climate, day: Number(drawn.parentElement.dataset.day) };
        this._sel = null;
        this._lsel = null;
        return this._render();
      }
      const block = e.target.closest('.lblock');
      if (block) {
        if (Date.now() - (this._layerMoved || 0) < 300) return;
        const lbar = block.parentElement;
        this._sel = null;
        this._lsel = { climate: lbar.dataset.climate, layer: lbar.dataset.layer, day: Number(lbar.dataset.day), idx: Number(block.dataset.idx) };
        return this._render();
      }
      // A tap on a slot, or on a handle: the handles are wider than a short slot (a quarter of
      // an hour, or two hours on a phone), so a tap that lands on one opens the slot under it
      const handle = e.target.closest('.handle');
      const seg = handle ? null : e.target.closest('.seg');
      if ((!seg && !handle) || Date.now() - (this._slotMoved || 0) < 300 || Date.now() - (this._handleMoved || 0) < 300) return;
      const bar = (seg || handle).parentElement;
      if (bar.classList.contains('locked')) {
        this._expanded = { climate: bar.dataset.climate, day: Number(bar.dataset.day) };
        this._sel = null;
        this._lsel = null;
        return this._render();
      }
      const climate = bar.dataset.climate;
      if (!this._mayEdit(climate)) return; // read-only weeks: a tap opens nothing
      const day = Number(bar.dataset.day);
      let idx = seg ? Number(seg.dataset.idx) : 0;
      let own = false;
      let minute = this._minuteAt(bar, e.clientX);
      if (handle) {
        const down = this._downAt;
        this._downAt = null;
        minute = this._minuteAt(bar, down && Date.now() - down.t < 1000 ? down.x : e.clientX);
        this._week(climate)[day].forEach((s, i) => { if (s.start <= minute) idx = i; });
        // A handle of the selected slot: the slot stays selected
        const edge = Number(handle.dataset.idx);
        own = !!this._sel && this._sel.climate === climate && this._sel.day === day && (this._sel.idx === edge || this._sel.idx === edge - 1);
      }
      const t = Date.now();
      const lc = this._lastClick;
      this._lastClick = { climate, day, t, x: e.clientX };
      if (lc && lc.climate === climate && lc.day === day && t - lc.t < 400 && Math.abs(lc.x - e.clientX) < 10) {
        this._lastClick = null;
        // On a slot narrower than its two handles, the first tap selects the slot, and the
        // second one lands on a handle of the slot selected: it still cuts the slot. On a
        // wider slot, a double tap on its own handle does nothing, as before
        const segs = this._week(climate)[day];
        const width = ((idx < segs.length - 1 ? segs[idx + 1].start : DAY_MIN) - segs[idx].start) * (bar.getBoundingClientRect().width / DAY_MIN);
        const short = width > 0 && width <= 2 * HANDLE_WIDTH;
        if (!handle || !own || short) this._split(climate, day, minute, short);
        return;
      }
      if (own) return;
      const sel = this._sel;
      if (!sel || sel.climate !== climate || sel.day !== day || sel.idx !== idx) {
        this._overrideSel = null;
        this._lsel = null;
        this._sel = { climate, day, idx };
        this._focus = climate;
        this._render();
      }
    });

    // Enter in a schedule's name field confirms (Create / Rename)
    root.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !e.target.hasAttribute('data-sched-name')) return;
      const ok = root.querySelector('.sched-menu .btn.primary');
      if (ok) ok.click();
    });

    listenTimeFields(this, (el, next) => this._timeFieldDone(el, next));

    // Typing a temperature for a thermostat's preset means "use a temperature"
    root.addEventListener('input', (e) => {
      if (e.target.hasAttribute('data-rule-template')) {
        const before = !!this._rulesDraft;
        this._editRules((d) => { d.rules[Number(e.target.dataset.ruleTemplate)].template = e.target.value; });
        // Shows or hides Cancel, Save and "unsaved"; the text and the caret are kept
        if (before !== !!this._rulesDraft) this._render();
        this._syncPreview();
        return;
      }
      if (e.target.hasAttribute('data-layer-name') || e.target.hasAttribute('data-layer-condition')) {
        const before = this._layerFormState();
        this._layerEd[e.target.hasAttribute('data-layer-name') ? 'name' : 'condition'] = e.target.value;
        this._layerEd.error = null;
        // Save enabled or not, why it is not; the text and the caret are kept
        if (before !== this._layerFormState()) this._render();
        this._syncPreview();
        return;
      }
      if (e.target.hasAttribute('data-cell-temp')) this._cellChoose('temperature');
      if (e.target.hasAttribute('data-cell-cool')) this._cellChooseField(true);
    });

    root.addEventListener('change', (e) => {
      const el = e.target;
      if (el.hasAttribute('data-rule-schedule')) {
        this._editRules((d) => { d.rules[Number(el.dataset.ruleSchedule)].schedule = el.value || null; });
        this._render();
      } else if (el.hasAttribute('data-rules-default')) {
        this._editRules((d) => { d.def = el.value || null; });
        this._render();
      } else if (el.hasAttribute('data-cell-preset')) {
        this._cellChoose('own'); // picking one of the thermostat's presets means "use it"
      } else if (el.matches('.cell-ed input[name="cell-choice"]')) {
        this._cellCoolNote();
      } else if (el.hasAttribute('data-cell-color')) {
        this._cellCoolColor();
      } else if (el.hasAttribute('data-cell-cool-color')) {
        el.setAttribute('data-chosen', ''); // the user's own cool color: it no longer follows the color
      } else if (el.hasAttribute('data-override-temperature') && Number.isFinite(parseDecimal(el.value)) && this._overrideSel) {
        const c = this._overrideSel.climate;
        this._sendOverride(c, overrideWithTemperature(this._overrides()[c], this._source(), c, parseDecimal(el.value), this._hass));
      } else if (el.hasAttribute('data-slot-setting') && this._sel) {
        const { climate, day, idx } = this._sel;
        this._moreOpen = true;
        this._setSlotSetting(climate, day, idx, el.dataset.slotSetting, el.value || null);
      }
    });
    // "More settings" of a slot stays open or closed across redraws (toggle does not bubble)
    root.addEventListener('toggle', (e) => {
      if (!e.target.matches || !e.target.matches('.editor details.more')) return;
      if (!e.target.matches('.cell-ed details.more')) this._moreOpen = e.target.open;
      this._placeEditor(); // taller or shorter: it may no longer fit where it is
      // Opened by the user (a redraw opens it again too): what it holds comes into sight
      const tapped = this._moreTapped;
      this._moreTapped = false;
      const body = e.target.closest('.ed-body');
      if (!tapped || !e.target.open || !body) return;
      const below = e.target.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom;
      if (below > 0) body.scrollTop += Math.min(below, e.target.getBoundingClientRect().top - body.getBoundingClientRect().top);
    }, true);
    root.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('.editor details.more > summary')) this._moreTapped = true;
    }, true);
  }

  // Shown when the viewed tab is not the active schedule: activate it from the card,
  // without a separate input_select card.
  _scheduleBarHtml(active) {
    if (!this._schedule || this._schedule === active) return '';
    const t = this._loc.t;
    // The active schedule's name leads to it: its tab on a dashboard, its page in the panel
    const name = this._config.panel
      ? `<span class="mi-link" role="link" tabindex="0" data-navigate="${panelPath(`schedules/${esc(active)}`)}">${esc(this._scheduleName(active))}</span>`
      : `<span class="mi-link" role="link" tabindex="0" data-show-schedule="${esc(active)}">${esc(this._scheduleName(active))}</span>`;
    const current = active ? t('activeScheduleBar', { schedule: name }) : esc(t('noActiveSchedule'));
    return `<div class="schedule-bar">
      <span>${current}</span>
      <button class="btn small" data-act="activate-schedule">${esc(t('activate', { schedule: this._scheduleName(this._schedule) }))}</button>
    </div>`;
  }

  // Drop-down menus of the schedule tabs: "+" (new schedule: empty or a copy, then its name)
  // and "⋮" (the open schedule: rename, move, delete). Positioned under the clicked button.
  _schedMenuHtml() {
    const ed = this._schedEd;
    if (!ed) return '';
    const t = this._loc.t;
    const schedules = this._schedules();
    const item = (act, label, extra = '', disabled = false, cls = 'mi') =>
      `<button class="${cls}" data-act="${act}" ${extra} ${disabled ? 'disabled' : ''}><span>${label}</span></button>`;
    const err = this._schedErr ? `<div class="sched-err">${esc(this._schedErr)}</div>` : '';
    const cancel = `<button class="btn small" data-act="schedule-close">${esc(t('cancel'))}</button>`;
    const nameForm = (value, act, label) => `<div class="sched-form">
        <input data-sched-name value="${esc(value)}" placeholder="${esc(t('scheduleName'))}">
        ${err}
        <div class="sched-btns"><button class="btn small primary" data-act="${act}">${esc(label)}</button>${cancel}</div>
      </div>`;
    let body;
    if (ed.kind === 'new') {
      if (ed.step === 'name') {
        const from = ed.copy ? t('copyOfName', { name: this._scheduleName(ed.copy) }) : t('emptySchedule');
        body = `<div class="mh">${esc(t('newSchedule'))} · ${esc(from)}</div>${nameForm('', 'schedule-create', t('create'))}`;
      } else {
        body = `<div class="mh">${esc(t('newSchedule'))}</div>
          ${item('schedule-pick', esc(t('emptySchedule')), 'data-copy=""')}
          <div class="sep"></div>
          ${schedules.map((m) => item('schedule-pick', esc(t('copyOfName', { name: this._scheduleName(m) })), `data-copy="${esc(m)}"`)).join('')}`;
      }
    } else {
      const id = ed.id;
      const name = this._scheduleName(id);
      if (ed.step === 'rename') {
        // The id does not change: automations use it
        body = `<div class="mh">${esc(t('scheduleId', { id }))}</div>${nameForm(name, 'schedule-rename', t('rename'))}`;
      } else if (ed.step === 'delete') {
        body = `<div class="sched-form">${esc(t('confirmDelete', { name }))}
          <div class="sched-btns"><button class="btn small danger" data-act="schedule-delete-confirm">${esc(t('deleteSchedule'))}</button>${cancel}</div></div>`;
      } else {
        const i = schedules.indexOf(id);
        const src = this._source();
        const inRules = src.rules().some((r) => r.schedule === id) || src.defaultSchedule() === id;
        const reason = id === this._activeSchedule() ? t('cannotDeleteActive') : schedules.length < 2 ? t('cannotDeleteLast')
          : inRules ? t('cannotDeleteInRules') : '';
        // On a dashboard, the schedule's page in the panel, for whoever may open the panel (Set
        // up); in the panel, the page is a row or the page itself
        const open = this._config.panel || !src.editable ? ''
          : `<button class="mi" data-navigate="${panelPath(`schedules/${esc(id)}`)}"><span>${esc(t('openInPanel', { panel: panelTitle(this._hass) }))}</span></button><div class="sep"></div>`;
        // A schedule's sheet shows one tab (`schedule_tabs: 'one'`): no tab to move it next to; the
        // list moves it up or down
        const list = this._view === 'schedules';
        const moves = this._config.schedule_tabs === 'one' ? ''
          : `${item('schedule-move', esc(t(list ? 'moveUp' : 'moveLeft')), 'data-dir="-1"', i <= 0)}
          ${item('schedule-move', esc(t(list ? 'moveDown' : 'moveRight')), 'data-dir="1"', i >= schedules.length - 1)}`;
        // The list's rows have no Activate button: it broke their layout
        const activate = list && id !== this._activeSchedule()
          ? `${item('activate-schedule', esc(t('panelActivate')), `data-schedule="${esc(id)}"`)}<div class="sep"></div>` : '';
        // The icon is the schedule switch's: set where Home Assistant sets every entity's icon, which
        // Home Assistant keeps for admins
        const icon = src.scheduleEntity(id) && src.admin ? item('schedule-icon', esc(t('changeIcon'))) : '';
        body = `${activate}${open}${item('schedule-rename-open', esc(t('renameMenu')))}
          ${icon}
          ${moves}
          <div class="sep"></div>
          ${item('schedule-delete', `${esc(t('deleteMenu'))}${reason ? `<small>${esc(reason)}</small>` : ''}`, '', !!reason, 'mi danger')}`;
      }
    }
    const side = ed.right != null ? `right:${ed.right}px` : `left:${ed.left || 0}px`;
    return `<div class="menu sched-menu" style="top:${ed.top || 0}px;${side}">${body}</div>`;
  }

  // Schedule actions (canPlan): unsaved edits of the weeks are saved first
  async _scheduleAction(act, ds, el) {
    const t = this._loc.t;
    const ed = this._schedEd;
    this._schedErr = '';
    if (act === 'schedule-new' || act === 'schedule-menu') {
      const kind = act === 'schedule-new' ? 'new' : 'menu';
      const id = (el && el.dataset.schedule) || this._schedule;
      if (ed && ed.kind === kind && (kind === 'new' || ed.id === id)) { this._schedEd = null; return this._render(); }
      // Under the button: from its left edge, or from its right edge for a button on the right
      // (the page's ⋮, above the card), so the menu stays in the window
      const card = this.shadowRoot.querySelector('ha-card').getBoundingClientRect();
      const b = el ? el.getBoundingClientRect() : { bottom: 0, left: 0, right: 0 };
      const onRight = b.left - card.left > card.width / 2;
      const left = Math.max(8, Math.min(b.left - card.left, card.width - 280));
      this._schedEd = { kind, id, step: kind === 'new' ? 'pick' : 'list', top: b.bottom - card.top + 4,
        ...(onRight ? { right: Math.max(0, card.right - b.right) } : { left }) };
      return this._render();
    }
    if (act === 'schedule-close' || !ed) { this._schedEd = null; return this._render(); }
    if (act === 'schedule-pick') { ed.copy = ds.copy || null; ed.step = 'name'; return this._renderSchedMenu(); }
    if (act === 'schedule-rename-open') { ed.step = 'rename'; return this._renderSchedMenu(); }
    if (act === 'schedule-icon') {
      this._schedEd = null;
      this._render();
      return openMoreInfo(this, this._source().scheduleEntity(ed.id), 'settings');
    }
    if (act === 'schedule-delete') { ed.step = 'delete'; return this._render(); }
    const keep = this._schedules().map((id) => ({ id }));
    const nameInput = this.shadowRoot.querySelector('input[data-sched-name]');
    const checkName = (except) => {
      const name = nameInput ? nameInput.value.trim() : '';
      const taken = this._schedules().some((m) => m !== except && this._scheduleName(m).trim().toLowerCase() === name.toLowerCase());
      this._schedErr = !name ? t('nameRequired') : taken ? t('nameTaken') : '';
      if (this._schedErr) this._renderSchedMenu(name);
      return this._schedErr ? null : name;
    };
    let list;
    let created = false;
    if (act === 'schedule-create') {
      const name = checkName(null);
      if (!name) return;
      list = [...keep, ed.copy ? { name, copy_of: ed.copy } : { name }];
      created = true;
    } else if (act === 'schedule-rename') {
      const name = checkName(ed.id);
      if (!name) return;
      list = keep.map((m) => (m.id === ed.id ? { id: m.id, name } : m));
    } else if (act === 'schedule-move') {
      const i = keep.findIndex((m) => m.id === ed.id);
      const j = i + Number(ds.dir);
      if (i < 0 || j < 0 || j >= keep.length) return;
      [keep[i], keep[j]] = [keep[j], keep[i]];
      list = keep;
    } else if (act === 'schedule-delete-confirm') {
      list = keep.filter((m) => m.id !== ed.id);
    } else return;
    this._schedEd = null;
    this._render(); // the menu closes at once, not when the integration answers
    if (this._dirty && !(await this._save())) return;
    try {
      const result = await this._source().setSchedules(list, this._revision);
      if (result && result.revision != null) this._revision = result.revision;
      if (created && result && result.schedules) {
        this._wantSchedule = result.schedules[result.schedules.length - 1].id;
        // The panel's list: the new schedule's sheet, to set its weeks
        if (this._view === 'schedules') openPanel(`schedules/${this._wantSchedule}`);
      }
    } catch (e) {
      this._msg = e && e.code === 'stale' ? t('stale') : errorText(t, e);
    }
    this._render();
  }

  // Redraws with the schedule menu's name field focused (keeping what was typed)
  _renderSchedMenu(typed) {
    this._draw();
    this._restoreSchedName(typed, true);
  }

  // Where a change comes from, for the logbook: the panel, or a card (none: older integrations)
  _changeSource() {
    return this._config.panel ? 'panel' : undefined;
  }

  async _activateSchedule(schedule) {
    try {
      await this._source().activateSchedule(schedule, this._changeSource());
      this._msg = this._loc.t('scheduleActivated', { schedule: this._scheduleName(schedule) });
    } catch (e) {
      this._msg = errorText(this._loc.t, e);
    }
    this._render();
  }

  // The presets tab opened on a thermostat (a slot's setpoint link): its row is brought into
  // view, once
  _showTargetRow() {
    const row = this.shadowRoot.querySelector('.pv-table tr.target');
    if (!row || this._targetShown === row.dataset.climate) return;
    this._targetShown = row.dataset.climate;
    if (typeof row.scrollIntoView === 'function') row.scrollIntoView({ block: 'center' });
  }

  // Whether a week uses a preset in an HVAC mode, heat or cool (a heat/cool slot uses both), on
  // a thermostat that has no value of its own for it there: the preset's temperature for that
  // HVAC mode is what its slot sends. In a heat/cool slot, only a temperature of its own counts
  _usedIn(id, mode) {
    const src = this._source();
    for (const [climate, bySchedule] of Object.entries(src.weeks())) {
      const own = src.mapping(climate)[id] || {};
      const number = (mode === 'cool' ? 'cool_temperature' : 'temperature') in own;
      for (const week of Object.values(bySchedule)) {
        for (const slot of week.flat().map(parseSlot)) {
          if (slot.preset !== id || hasNoPreset(slot)) continue;
          const on = slotModeOn(this._hass, climate, slot) || 'heat';
          // A heat/cool slot sends two numbers: one of the thermostat's own presets gives none
          if (on === 'heat_cool' ? !number : on === mode && !number && !('preset_mode' in own)) return true;
        }
      }
    }
    return false;
  }

  // What a preset gives a thermostat by default, in each HVAC mode (valueOn without a value set
  // by hand): its own preset of the same name when the option allows it, else the preset's
  // temperature, for the HVAC modes the preset has a temperature for
  _cellDefaults(climate, preset) {
    return valueOn(preset, null, this._hass, climate, this._source().usePresets());
  }

  // The cell popover takes the thermostat's current state (#91, lot 3): its setpoint, as the
  // temperature (the cooling one while an air conditioner that also heats cools), its fan and
  // its vanes. Never its preset: the preset is what the user is defining. The user taps OK to save.
  _captureCell(climate) {
    const root = this.shadowRoot;
    const state = captureState(this._hass, climate);
    if (!state) return;
    const field = (selector) => root.querySelector(`.cell-ed ${selector}`);
    if (state.temperature != null) {
      const cooling = (state.hvac === 'cool' || !field('[data-cell-temp]')) && field('[data-cell-cool]');
      field(cooling ? '[data-cell-cool]' : '[data-cell-temp]').value = this._loc.number(state.temperature);
      this._cellChooseField(!!cooling);
    }
    for (const attr of SETTING_ATTRS) {
      const select = field(`[data-cell-setting="${attr}"]`);
      if (!select || !(attr in state.settings)) continue;
      select.value = state.settings[attr];
      select.closest('details').open = true;
    }
    const button = field('[data-act="capture"]');
    if (button) {
      button.innerHTML = `<ha-icon icon="mdi:eyedropper-variant"></ha-icon> ${esc(this._loc.t('captured'))}`;
      setTimeout(() => { if (button.isConnected) button.innerHTML = `<ha-icon icon="mdi:eyedropper-variant"></ha-icon> ${esc(this._loc.t('capture'))}`; }, 2000);
    }
  }

  // A temperature field of the cell popover used: its row is chosen. The cooling field is a row
  // of the heating question on an air conditioner that only cools
  _cellChooseField(cooling) {
    const root = this.shadowRoot;
    if (!cooling) return this._cellChoose('temperature');
    const own = root.querySelector('.cell-ed input[name="cell-cool-choice"][value="temperature"]');
    if (own) own.checked = true;
    else this._cellChoose('cool');
    return undefined;
  }

  // Chooses a row of the cell popover: using a row's field means "use it"
  _cellChoose(choice) {
    const radio = this.shadowRoot.querySelector(`.cell-ed input[name="cell-choice"][value="${choice}"]`);
    if (radio) radio.checked = true;
    this._cellCoolNote();
  }

  // What an empty cooling field gives, in words: "Default (25°)", "Default (its Comfort preset,
  // 25°)", or "Not used when cooling" when the preset has no value there. `cell`: the value
  // being set by hand, without a cooling temperature
  _coolFallbackText(climate, preset, cell) {
    const t = this._loc.t;
    const value = valueOn(preset, cell, this._hass, climate, this._source().usePresets());
    if ('cool_temperature' in value) return t('presetAuto', { value: `${this._loc.number(value.cool_temperature)}°` });
    if (!('cool_preset_mode' in value)) return t('notWhenCooling');
    const temperature = this._source().coolPresetTemperature(climate, value.cool_preset_mode);
    const name = t('cellOwnPreset', { preset: ownPresetName(this._hass, climate, value.cool_preset_mode, this._loc) });
    return t('presetAuto', { value: typeof temperature === 'number' ? `${name}, ${this._loc.number(temperature)}°` : name });
  }

  // The default when cooling, in the cell popover: what the thermostat then gets, from the row
  // chosen when heating (one of the thermostat's own presets is sent when cooling too)
  _cellCoolNote() {
    const root = this.shadowRoot;
    const note = root.querySelector('.cell-ed .pv-cooldefault');
    const sel = this._cell;
    if (!note || !sel || !sel.climate) return;
    const choice = (root.querySelector('.cell-ed input[name="cell-choice"]:checked') || {}).value;
    const own = (root.querySelector('.cell-ed [data-cell-preset]') || {}).value;
    const preset = this._presets().find((l) => l.id === sel.preset);
    if (preset) note.textContent = this._coolFallbackText(sel.climate, preset, choice === 'own' && own ? { preset_mode: own } : null);
  }

  // The cool color of the preset popover follows the color while the user has not chosen one
  _cellCoolColor() {
    const root = this.shadowRoot;
    const cool = root.querySelector('.cell-ed [data-cell-cool-color]');
    if (cool && !cool.hasAttribute('data-chosen')) cool.value = derivedCoolColor(root.querySelector('.cell-ed [data-cell-color]').value);
  }

  // Temperature a preset gives a thermostat (presetTemperatureOf)
  _presetTemperature(climate, target) {
    return presetTemperatureOf(this._source(), climate, target);
  }

  // Temperature a preset gives a thermostat when it cools (coolPresetTemperatureOf)
  _coolPresetTemperature(climate, target) {
    return coolPresetTemperatureOf(this._source(), climate, target);
  }

  // What a preset means for a thermostat: its mapping (as computed by the integration), else
  // the default for a thermostat the integration does not know yet
  _targetOf(climate, preset) {
    const known = this._source().targets(climate)[preset.id];
    if (known) return known;
    return valueOn(preset, this._source().mapping(climate)[preset.id], this._hass, climate, this._source().usePresets());
  }

  // On a dashboard, the card shows the weeks; the presets, the rules and the thermostats are set
  // in the Chauffage panel (canSetUp, as the panel). The legend of the presets ends with the
  // link to set them; the panel's tabs lead to the rest. In the panel, no link to the panel.
  // The card's top right: the Chauffage panel, for users who may set up (canSetUp), as the
  // dashboards' own panels
  _panelOpenHtml() {
    if (this._config.panel) return '';
    const hass = this._hass;
    if (!this._source().editable) return '';
    const label = this._loc.t('openInPanel', { panel: panelTitle(hass) });
    return `<button class="panel-open" data-navigate="${panelPath('')}" title="${esc(label)}" aria-label="${esc(label)}"><ha-icon icon="chauffage:logo"></ha-icon></button>`;
  }

  _settingsLinkHtml() {
    if (this._config.panel || !this._source().editable) return '';
    return `<span class="mi-link settings-link" role="link" tabindex="0" data-navigate="${panelPath('presets')}">${esc(this._loc.t('setPresets'))}</span>`;
  }

  // Activation rules being edited ({ rules, def }), or the integration's when nothing is edited
  _rulesShown() {
    const src = this._source();
    return this._rulesDraft || { rules: src.rules().map((r) => ({ ...r })), def: src.defaultSchedule() };
  }

  // The "Rules" view: one row per rule (template, the schedule it activates or "given by the
  // template", what it gives now), then the schedule when no rule applies. Rules shown are tried
  // by the integration as they are typed (_syncPreview); otherwise its results for the saved ones.
  _rulesViewHtml() {
    const t = this._loc.t;
    const src = this._source();
    const editable = src.editable;
    const { rules, def } = this._rulesShown();
    const saved = src.rules();
    const results = src.ruleResults();
    const schedules = this._schedules();
    const options = (selected) => schedules
      .map((id) => `<option value="${esc(id)}"${id === selected ? ' selected' : ''}>${esc(this._scheduleName(id))}</option>`).join('');
    const ro = editable ? '' : ' disabled';
    const live = this._preview && this._preview.data;
    // What a rule gives now: tried while typed, or the integration's result for the same saved rule
    const stateOf = (rule, i) => {
      const tried = live && this._preview.rules[i];
      if (tried && tried.template === rule.template && tried.schedule === (rule.schedule || null)) {
        return { result: live.results[i], text: live.texts[i], error: live.errors[i], live: true };
      }
      const s = saved[i];
      const same = s && s.template === rule.template.trim() && (s.schedule || null) === (rule.schedule || null);
      return same ? { result: results[i] } : null;
    };
    const rows = rules.map((rule, i) => {
      const st = rule.template.trim() ? stateOf(rule, i) : null;
      let cls = 'unsaved';
      let label = t('ruleUnsaved');
      if (st && st.result == null) [cls, label] = ['error', t('ruleError')];
      else if (st && !rule.schedule) [cls, label] = st.result ? ['true', `→ ${this._scheduleName(st.result)}`] : ['false', t('ruleNoSchedule')];
      else if (st) [cls, label] = st.result ? ['true', t('ruleTrue')] : ['false', t('ruleFalse')];
      let detail = '';
      if (st && st.live && st.error) detail = st.error;
      else if (st && st.live && st.text != null) {
        detail = t('ruleText', { text: st.text });
        const boolean = BOOLEAN_WORDS.includes(st.text.trim().toLowerCase());
        if (rule.schedule && !boolean) detail += ` · ${t('ruleNotBoolean')}`;
        if (!rule.schedule && !st.result) detail += ` · ${t(boolean ? 'ruleChooseSchedule' : 'ruleNamesNone')}`;
      }
      const tools = editable ? `<span class="rule-tools">
          <button class="btn icon" data-act="rule-up" data-idx="${i}" title="${esc(t('ruleUp'))}"${i ? '' : ' disabled'}>↑</button>
          <button class="btn icon" data-act="rule-down" data-idx="${i}" title="${esc(t('ruleDown'))}"${i < rules.length - 1 ? '' : ' disabled'}>↓</button>
          <button class="btn icon" data-act="rule-delete" data-idx="${i}" title="${esc(t('delete'))}">✕</button></span>` : '';
      return `<div class="rule">
        <div class="rule-head"><span class="rule-num">${i + 1}</span><span class="rule-state ${cls}">${esc(label)}</span>${tools}</div>
        <textarea data-rule-template="${i}" rows="2" spellcheck="false" placeholder="{{ is_state('sensor.edf_tempo_color', 'red') }}"${editable ? '' : ' readonly'}>${esc(rule.template)}</textarea>
        ${detail ? `<div class="rule-result${st.error ? ' error' : ''}">${esc(detail)}</div>` : ''}
        <label class="rule-then">${esc(t('ruleActivates'))} <select data-rule-schedule="${i}"${ro}>
          <option value=""${rule.schedule ? '' : ' selected'}>${esc(t('ruleTemplateGives'))}</option>${options(rule.schedule)}</select></label>
      </div>`;
    }).join('');
    // What the integration's rules give now, and a schedule chosen by hand meanwhile
    let outcome = '';
    if (saved.length) {
      const first = saved.findIndex((_, i) => results[i]);
      const given = first >= 0 ? saved[first].schedule || results[first] : src.defaultSchedule();
      const active = this._activeSchedule();
      outcome = !given ? t('rulesNoOutcome') : t('rulesOutcome', { schedule: this._scheduleName(given) });
      if (given && active && given !== active) outcome += ` ${t('rulesByHand', { schedule: this._scheduleName(active) })}`;
    }
    const actions = editable ? `<div class="ed-actions start">
        <button class="btn" data-act="rule-add">${esc(t('ruleAdd'))}</button>
        ${this._rulesDraft ? `<button class="btn" data-act="rules-cancel">${esc(t('cancel'))}</button>` : ''}
        <button class="btn primary" data-act="rules-save"${this._rulesDraft ? '' : ' disabled'}>${esc(t('save'))}</button></div>` : '';
    return `<div class="rules-view">
      <div class="muted">${esc(t('rulesIntro'))} <a class="rules-try" href="/developer-tools/template" target="_top">${esc(t('rulesTry'))}</a></div>
      ${rules.length ? rows : `<div class="rules-empty muted">${esc(t('rulesEmpty'))}</div>`}
      ${rules.length ? `<label class="rule-then rules-default">${esc(t('rulesOtherwise'))} <select data-rules-default${ro}>
        <option value=""${def ? '' : ' selected'}>${esc(t('rulesKeep'))}</option>${options(def)}</select></label>` : ''}
      ${outcome ? `<div class="rules-outcome">${esc(outcome)}</div>` : ''}
      ${actions}
    </div>`;
  }

  // The rules shown are tried by the integration (chauffage/rules/preview, canSetUp: a template
  // can read any entity), again whenever their entities change; a new try once they are edited
  // (after a short pause in the typing), none outside the "Rules" view
  _syncPreview() {
    if (!this._hass) return;
    const src = this._source();
    const usable = src.ready && src.editable && this._hass.connection;
    const ed = this._view === 'schedules' && this._layerEd;
    // A rule with a schedule is true or false: what a layer's condition is
    const rules = !usable ? []
      : this._view === 'rules' ? this._rulesShown().rules.map(plainRule)
        : ed && ed.condition.trim() ? [{ template: ed.condition, schedule: ed.schedule }] : [];
    const key = JSON.stringify(rules);
    if (key === this._previewKey) return;
    this._previewKey = key;
    clearTimeout(this._previewTimer);
    this._closePreview();
    if (!rules.length) return;
    this._previewTimer = setTimeout(() => {
      const sub = { rules, data: null };
      this._previewSub = sub;
      sub.unsub = this._hass.connection.subscribeMessage((data) => {
        if (this._previewSub !== sub) return;
        sub.data = data;
        this._preview = sub; // kept while the next try starts: rules unchanged still show it
        this._render();
      }, { type: 'chauffage/rules/preview', rules });
      sub.unsub.catch(() => {});
    }, this._previewDelay);
  }

  _closePreview() {
    if (!this._previewSub) return;
    this._previewSub.unsub.then((unsub) => unsub()).catch(() => {});
    this._previewSub = null;
  }

  // Edits the draft of the rules (created from the integration's on the first change; dropped
  // when the edits are undone, so that nothing is left to save)
  _editRules(change) {
    const draft = this._rulesShown();
    change(draft);
    const src = this._source();
    const state = (rules, def) => JSON.stringify([rules.map(plainRule), def || null]);
    this._rulesDraft = state(draft.rules, draft.def) !== state(src.rules(), src.defaultSchedule()) ? draft : null;
    this._msg = '';
  }

  async _rulesAction(act, ds) {
    const i = Number(ds.idx);
    if (act === 'rule-add') {
      this._editRules((d) => d.rules.push({ template: '', schedule: this._schedules()[0] }));
    } else if (act === 'rule-up' || act === 'rule-down') {
      const j = act === 'rule-up' ? i - 1 : i + 1;
      this._editRules((d) => { [d.rules[i], d.rules[j]] = [d.rules[j], d.rules[i]]; });
    } else if (act === 'rule-delete') {
      this._editRules((d) => d.rules.splice(i, 1));
    } else if (act === 'rules-cancel') {
      this._rulesDraft = null;
      this._msg = '';
    } else if (act === 'rules-save') {
      const { rules, def } = this._rulesShown();
      try {
        await this._source().setRules(
          rules.filter((r) => r.template.trim()).map((r) => plainRule({ ...r, template: r.template.trim() })), def || null);
        this._rulesDraft = null;
        this._msg = this._loc.t('saved');
      } catch (err) {
        this._msg = errorText(this._loc.t, err);
      }
    }
    return this._render();
  }

  // The panel's Thermostats page: every scheduled thermostat, by name. A row says what matters
  // first: the thermostat (it opens its page), whether Chauffage controls it, the cards that show
  // it. Pause is at hand; the rarer actions (open it, its devices, forget it) wait behind ⋮.
  _thermostatsViewHtml() {
    const t = this._loc.t;
    const src = this._source();
    const editable = src.editable;
    const scheduled = [...src.scheduled()].sort((a, b) => this._name(a).localeCompare(this._name(b)));
    // The cards that show each thermostat, read from the dashboards once
    if (this._placements === undefined) {
      this._placements = null;
      placements(this._hass).then((p) => { this._placements = p; this._render(); });
    }
    const placesLine = (climate) => (this._placements
      ? `<div class="th-cards">${placesHtml(t, this._placements[climate] || [])}</div>` : '');
    // A row opens the thermostat's sheet; only a paused thermostat has a badge, the exception. Its
    // actions wait in its ⋮ menu (canSetUp)
    const rows = scheduled.map((climate) => {
      const paused = src.paused(climate);
      const open = this._thMore && this._thMore.climate === climate;
      const more = !editable ? ''
        : `<button class="icon-btn${open ? ' on' : ''}" data-act="thermostat-more" data-climate="${esc(climate)}" title="${esc(t('moreActions'))}" aria-label="${esc(t('moreActions'))}"><ha-icon icon="mdi:dots-vertical"></ha-icon></button>`;
      const icon = (this._hass.states[climate] || { attributes: {} }).attributes.icon || 'mdi:thermostat';
      return thRow(`class="th-row${paused ? ' paused' : ''}" data-climate="${esc(climate)}"`, `data-navigate="${esc(weeksPath(climate))}"`, icon,
        `${esc(this._name(climate))}${paused ? ` <span class="badge paused">${esc(t('paused'))}</span>` : ''}`,
        placesLine(climate), more);
    }).join('');
    // Schedule another thermostat: one of the climates Chauffage does not schedule yet
    const climates = Object.keys(this._hass.states).filter((e) => e.startsWith('climate.') && !scheduled.includes(e))
      .sort((a, b) => this._name(a).localeCompare(this._name(b)));
    const add = editable && climates.length ? `<div class="th-add"><div class="th-add-title">${esc(t('addThermostat'))}</div>
        <div class="th-add-row"><select data-add-climate>${climates.map((c) => `<option value="${esc(c)}">${esc(this._name(c))}</option>`).join('')}</select>
        <button class="btn primary" data-act="thermostat-add">${esc(t('scheduleThermostat'))}</button></div></div>` : '';
    // The integration's page: its options, its logs and its diagnostics. Home Assistant keeps it
    // for admins
    const integration = src.admin
      ? `<span class="mi-link" role="link" tabindex="0" data-navigate="${INTEGRATION_PAGE}">${esc(t('integrationPage'))}</span>` : '';
    return `<div class="thermostats-view"><div class="th-hint">${esc(t('thermostatsHint'))}</div><div class="th-list">${rows}</div>${add}
      ${integration ? `<div class="th-foot">${integration}</div>` : ''}</div>${this._thermostatMenuHtml()}`;
  }

  // A thermostat's ⋮ menu on the Thermostats page, floating as every ⋮ menu of the card: Pause or
  // Control, the thermostat and its devices, Forget (then its confirmation, in the menu)
  _thermostatMenuHtml() {
    const m = this._thMore;
    if (!m || !this._source().scheduled().includes(m.climate)) return '';
    const t = this._loc.t;
    const src = this._source();
    const ref = `data-climate="${esc(m.climate)}"`;
    const item = (attrs, label, cls = 'mi') => `<button class="${cls}" ${attrs}><span>${label}</span></button>`;
    const body = this._forgetAsk === m.climate
      ? `<div class="mh">${esc(t('forgetText', { name: this._name(m.climate) }))}</div>
        <div class="sched-btns"><button class="btn small danger" data-act="thermostat-forget-confirm" ${ref}>${esc(t('forgetConfirm'))}</button>
        <button class="btn small" data-act="thermostat-forget-cancel" ${ref}>${esc(t('cancel'))}</button></div>`
      : [
        src.paused(m.climate) ? item(`data-act="resume" ${ref}`, esc(t('resumeShort'))) : item(`data-act="pause" ${ref}`, esc(t('pauseShort'))),
        '<div class="sep"></div>',
        item(`data-more-info="${esc(m.climate)}"`, esc(t('openThermostat'))),
        // The devices' pages: Home Assistant keeps them for admins
        ...(src.admin ? thermostatDevices(this._hass, src, m.climate) : []).map((id) => item(`data-device="${esc(id)}"`, esc(deviceLabel(this._hass, id)))),
        '<div class="sep"></div>',
        item(`data-act="thermostat-forget" ${ref}`, esc(t('forget')), 'mi danger'),
      ].join('');
    return `<div class="menu th-menu" style="top:${m.top}px;right:${m.right}px">${body}</div>`;
  }

  // The panel's Schedules page: one row per schedule, as the Thermostats page, the active one
  // marked; a row opens the schedule's sheet; Activate; its ⋮ renames, moves, deletes (canSetUp, as the panel);
  // + New schedule creates an empty one or a copy, as the card's +
  _schedulesViewHtml() {
    const t = this._loc.t;
    const src = this._source();
    const active = this._activeSchedule();
    const rows = this._schedules().map((id) => {
      const open = this._schedEd && this._schedEd.kind === 'menu' && this._schedEd.id === id;
      const more = !src.editable ? ''
        : `<button class="icon-btn${open ? ' on' : ''}" data-act="schedule-menu" data-schedule="${esc(id)}" title="${esc(t('scheduleMenu'))}" aria-label="${esc(t('scheduleMenu'))}"><ha-icon icon="mdi:dots-vertical"></ha-icon></button>`;
      return thRow(`class="th-row" data-schedule="${esc(id)}"`, `data-navigate="${panelPath(`schedules/${esc(id)}`)}"`,
        src.scheduleIcon(id) || 'mdi:calendar-clock',
        `${esc(this._scheduleName(id))}${id === active ? ` <span class="badge on">${esc(t('panelActive'))}</span>` : ''}`,
        '', more) + this._layerListHtml(id);
    }).join('');
    const add = src.editable ? `<div class="th-add"><button class="btn" data-act="schedule-new">+ ${esc(t('newSchedule'))}</button></div>` : '';
    return `<div class="thermostats-view schedules-view"><div class="th-list">${rows}</div>${add}</div>${this._schedMenuHtml()}`;
  }

  // A schedule's layers on the Schedules page, top first, then "+ Add a layer"
  _layerListHtml(schedule) {
    const t = this._loc.t;
    const src = this._source();
    const layers = src.layers(schedule);
    const ed = this._layerEd;
    const active = schedule === this._activeSchedule();
    const applying = src.layersApplying();
    // No reordering while one of the schedule's layers is open: its form takes the place of its row
    const movable = src.editable && !(ed && ed.schedule === schedule);
    // From the weakest to the one that wins: each row overrides the rows above it
    const rows = [...layers].reverse().map((layer) => {
      if (ed && ed.schedule === schedule && ed.id === layer.id) return this._layerFormHtml();
      const ref = `data-schedule="${esc(schedule)}" data-layer="${esc(layer.id)}"`;
      // In a column of its own: the badges line up, whatever the length of the names
      const state = !layer.enabled || !active ? null : applying.includes(layer.id) ? ['true', t('layerApplies')] : ['false', t('layerNotNow')];
      const text = `<span class="layer-name">${esc(layer.name)}</span>${layer.condition ? `<span class="layer-cond">${esc(layer.condition)}</span>` : ''}`;
      return `<div class="layer-row${layer.enabled ? '' : ' off'}" ${ref}>
        ${movable ? `<button class="layer-grip" title="${esc(t('layerMove'))}" aria-label="${esc(t('layerMove'))}"><ha-icon icon="mdi:drag"></ha-icon></button>` : '<span></span>'}
        ${src.editable ? `<button class="layer-text" data-act="layerlist-edit" ${ref} title="${esc(t('layerEdit'))}">${text}</button>` : `<div class="layer-text">${text}</div>`}
        <span class="layer-state">${state ? `<span class="rule-state ${state[0]}">${esc(state[1])}</span>` : ''}</span>
        ${src.editable ? `<button class="layer-switch" role="switch" aria-checked="${layer.enabled}" aria-label="${esc(t('layerEnabled'))}" title="${esc(t('layerEnabled'))}" data-act="layerlist-toggle" ${ref}></button>` : '<span></span>'}
      </div>`;
    }).join('');
    const form = ed && ed.schedule === schedule && !ed.id ? this._layerFormHtml() : '';
    const add = src.editable && !form ? `<div class="layer-add"><button class="btn" data-act="layerlist-add" data-schedule="${esc(schedule)}">${esc(t('layerAdd'))}</button></div>` : '';
    return `${rows}${form}${add}`;
  }

  // Another layer of the schedule has the name typed
  _layerNameTaken() {
    const { schedule, id, name } = this._layerEd;
    const typed = name.trim().toLocaleLowerCase();
    return this._source().layers(schedule).some((l) => l.id !== id && l.name.toLocaleLowerCase() === typed);
  }

  // What decides how the form looks, apart from the fields themselves
  _layerFormState() {
    return JSON.stringify([!!this._layerEd.name.trim(), this._layerNameTaken(), !!this._layerEd.error]);
  }

  // The form of a layer being added or edited; its condition is tried while typed (_syncPreview)
  _layerFormHtml() {
    const t = this._loc.t;
    const ed = this._layerEd;
    const live = this._preview && this._preview.data && this._preview.rules[0];
    const tried = live && live.template === ed.condition ? this._preview.data : null;
    let result = '';
    if (tried) {
      const [cls, label] = tried.results[0] == null ? ['error', t('ruleError')] : tried.results[0] ? ['true', t('ruleTrue')] : ['false', t('ruleFalse')];
      result = `<div class="rule-result"><span class="rule-state ${cls}">${esc(label)}</span>${tried.errors[0] ? ` ${esc(tried.errors[0])}` : ''}</div>`;
    }
    const taken = this._layerNameTaken();
    const problem = ed.error || (taken ? t('layerNameTaken') : '');
    const remove = !ed.id ? ''
      : ed.confirm ? `<button class="btn" data-act="layerlist-remove-confirm">${esc(t('layerRemoveConfirm'))}</button>`
        : `<button class="btn" data-act="layerlist-remove">${esc(t('delete'))}</button>`;
    return `<div class="layer-form">
      <label>${esc(t('layerName'))} <input data-layer-name value="${esc(ed.name)}"></label>
      <label>${esc(t('layerCondition'))}
        <textarea data-layer-condition rows="2" spellcheck="false" placeholder="{{ is_state('binary_sensor.office', 'on') }}">${esc(ed.condition)}</textarea></label>
      ${result}
      ${problem ? `<div class="rule-result error">${esc(problem)}</div>` : ''}
      <div class="ed-actions start">${remove}
        <button class="btn" data-act="layerlist-cancel">${esc(t('cancel'))}</button>
        <button class="btn primary" data-act="layerlist-save"${ed.name.trim() && !taken ? '' : ' disabled'}>${esc(t('save'))}</button></div>
    </div>`;
  }

  // Sends a schedule's new layers; the form closes once they are accepted
  async _setLayers(schedule, layers) {
    try {
      await this._source().setLayers(schedule, layers);
      this._layerEd = null;
      this._msg = '';
    } catch (err) {
      // In the form when one is open: the page's message may be below the end of the screen
      const message = this._loc.t('error', { message: err.message || err.code || err });
      if (this._layerEd) this._layerEd.error = message;
      else this._msg = message;
    }
    return this._render();
  }

  _layerListAction(act, ds) {
    const src = this._source();
    const ed = this._layerEd;
    if (act === 'layerlist-add') {
      this._layerEd = { schedule: ds.schedule, id: null, name: '', condition: '' };
      return this._render();
    }
    if (act === 'layerlist-cancel') {
      this._layerEd = null;
      return this._render();
    }
    if (act === 'layerlist-remove') {
      ed.confirm = true;
      return this._render();
    }
    const schedule = ed ? ed.schedule : ds.schedule;
    const layers = src.layers(schedule).map((l) => ({ ...l }));
    if (act === 'layerlist-save') {
      const fields = { name: ed.name.trim(), condition: ed.condition.trim() || null };
      if (ed.id) Object.assign(layers.find((l) => l.id === ed.id), fields);
      else layers.unshift({ ...fields, enabled: true });
      return this._setLayers(schedule, layers.map(({ name, enabled, condition, id }) => ({ name, enabled, condition, ...(id ? { id } : {}) })));
    }
    if (act === 'layerlist-remove-confirm') return this._setLayers(schedule, layers.filter((l) => l.id !== ed.id));
    const i = layers.findIndex((l) => l.id === ds.layer);
    if (act === 'layerlist-edit') {
      this._layerEd = { schedule, id: layers[i].id, name: layers[i].name, condition: layers[i].condition || '' };
      return this._render();
    }
    layers[i].enabled = !layers[i].enabled; // layerlist-toggle
    return this._setLayers(schedule, layers);
  }

  // A layer moved to another place of its schedule's stack (0: the top)
  _moveLayer(schedule, id, to) {
    const layers = this._source().layers(schedule).map((l) => ({ ...l }));
    const from = layers.findIndex((l) => l.id === id);
    if (from === to || to < 0 || to >= layers.length) return null;
    layers.splice(to, 0, layers.splice(from, 1)[0]);
    return this._setLayers(schedule, layers);
  }

  _forget(climate) {
    this._forgetAsk = null;
    return this._call((src) => src.forget(climate));
  }

  // Table: one column per preset (header: the preset, then its default temperature), one row per
  // thermostat; each cell says what that thermostat does with that preset
  _presetsViewHtml() {
    const t = this._loc.t;
    const src = this._source();
    const editable = src.editable;
    const presets = this._presets();
    const sel = this._cell;
    const isSel = (kind, preset, climate) => sel && sel.kind === kind && sel.preset === preset && (sel.climate || null) === (climate || null);
    const cell = (kind, preset, climate, inner, cls) => {
      const on = isSel(kind, preset, climate) ? ' on' : '';
      const attrs = `data-act="cell" data-kind="${kind}" data-preset="${esc(preset || '')}"${climate ? ` data-climate="${esc(climate)}"` : ''}`;
      return editable ? `<button class="cell ${cls}${on}" ${attrs}>${inner}</button>` : `<span class="cell ${cls}">${inner}</span>`;
    };
    // A preset's header holds all of it: its color, name and default temperature
    // On a thermostat's sheet, the presets themselves are not set (they are every thermostat's)
    const definitions = this._config.preset_definitions !== false;
    // Its temperature when heating, then when cooling with an air conditioner: "20° by default
    // · ❄ 25°". Either can be empty
    const anyCools = this._thermostats.some(({ entity }) => listsMode(this._hass, entity, 'cool'));
    const headDefaults = (l) => [l.temperature != null ? esc(t('defaultTemperature', { value: this._loc.number(l.temperature) })) : '',
      anyCools && l.cool_temperature != null ? `${hvacIconHtml('cool')}${esc(`${this._loc.number(l.cool_temperature)}°`)}` : ''].filter(Boolean).join(' · ');
    const headInner = (l) => `<span class="pv-pname"><i style="background:${l.color}"></i>${esc(l.name)}</span>
       <span class="pv-default">${headDefaults(l)}</span>`;
    const head = presets.map((l) => `<th>${definitions ? cell('preset', l.id, null, headInner(l), 'head')
      : `<span class="cell head">${headInner(l)}</span>`}</th>`).join('');
    let unknown = false;
    // What a preset does on a thermostat: its value, then what it is (the thermostat's own preset,
    // set here, or the default)
    const what = (entity, l) => {
      const explicit = src.mapping(entity);
      const target = this._targetOf(entity, l);
      // An air conditioner that only cools has no heating value; one that cools has a cooling
      // value: its cooling temperature, else what its own preset gives when cooling
      const coolOnly = coolsOnly(this._hass, entity);
      const usable = presetModes(target);
      const heats = !coolOnly && usable.includes('heat');
      const temp = heats ? this._presetTemperature(entity, target) : null;
      const coolTemp = listsMode(this._hass, entity, 'cool') ? this._coolPresetTemperature(entity, target) : null;
      let how;
      let cls;
      // On an air conditioner that heats and cools, which of the two values is set here
      const set = explicit[l.id] || {};
      const heatHere = 'temperature' in set || 'preset_mode' in set;
      const setHere = !isReversible(this._hass, entity) || heatHere === ('cool_temperature' in set) ? t('cellSetHere')
        : t(heatHere ? 'cellHeatSetHere' : 'cellCoolSetHere');
      if ('preset_mode' in target) {
        how = t('cellOwnPreset', { preset: ownPresetName(this._hass, entity, target.preset_mode, this._loc) });
        cls = 'preset';
        if (l.id in explicit) how += ` · ${setHere}`;
      } else if (l.id in explicit) {
        how = setHere;
        cls = 'custom';
      } else {
        how = t('cellDefault');
        cls = 'default';
      }
      if (temp == null && heats) unknown = true;
      // A fan or swing setting: one icon whatever their number (the popover details); a cooling
      // setpoint after the heating one, "🔥 20° · ❄ 25°"
      const tuned = SETTING_ATTRS.some((attr) => attr in target) ? '<span class="m tuned"><ha-icon icon="mdi:tune-variant"></ha-icon></span>' : '';
      const cool = coolTemp != null ? `${hvacIconHtml('cool')}${this._loc.number(coolTemp)}°` : '';
      // A heating setpoint known: "20°", with its icon next to a cooling one ("🔥 20° · ❄ 25°");
      // unknown: "?", unless the cooling one is the value. Only cooling, without a cooling
      // value: "—", the setpoint is left alone
      const heat = !heats ? '' : temp != null ? `${cool ? hvacIconHtml('heat') : ''}${this._loc.number(temp)}°` : cool ? '' : '?';
      // Nothing to show: "—" when the preset has no value here, "?" when the temperature of
      // the thermostat's own preset when cooling is not known yet
      const coolUnknown = !heats && usable.includes('cool');
      if (coolUnknown && !cool) unknown = true;
      const setpoint = cool ? `${heat ? `${heat} · ` : ''}${cool}` : heat || (coolUnknown ? '?' : '—');
      return { value: `${setpoint}${tuned}`, how, cls };
    };
    let body;
    const wanted = new URLSearchParams(window.location.search).get('thermostat');
    if (definitions) {
      const rows = this._thermostats.map(({ entity }) => {
        const cells = presets.map((l) => {
          const w = what(entity, l);
          return `<td>${cell('thermostat', l.id, entity, `<span class="pv-val">${w.value}</span> <span class="pv-how">${esc(w.how)}</span>`, w.cls)}</td>`;
        }).join('');
        // The row a slot's setpoint link asks for (?thermostat=…) stands out
        return `<tr data-climate="${esc(entity)}"${wanted === entity ? ' class="target"' : ''}><th class="name">${this._moreInfoLink(entity)}</th>${cells}</tr>`;
      }).join('');
      body = `<div class="table-outer"><div class="table-wrap"><table class="pv-table">
        <thead><tr><th></th>${head}</tr></thead>
        <tbody>${rows}</tbody>
      </table></div></div>`;
    } else {
      // One thermostat (its sheet in the panel): a list, one item per preset, not a table of one
      // row; an item opens the same editor as a cell of the table
      const entity = this._thermostats[0].entity;
      const items = presets.map((l) => {
        const w = what(entity, l);
        return cell('thermostat', l.id, entity, `<span class="pv-pname"><i style="background:${l.color}"></i>${esc(l.name)}</span>
          <span class="pv-val">${w.value}</span> <span class="pv-how">${esc(w.how)}</span>`, `pv-item ${w.cls}`);
      }).join('');
      body = `<div class="pv-list">${items}</div>`;
    }
    return `<div class="presets-view">
      ${definitions ? `<div class="pv-intro muted">${esc(t('presetsIntro'))}</div>` : ''}
      ${body}
      ${unknown ? `<div class="pv-note muted">${esc(t('presetsUnknown'))}</div>` : ''}
      ${editable && definitions ? `<button class="btn pv-add${sel && sel.kind === 'new' ? ' on' : ''}" data-act="cell" data-kind="new" data-preset="">${esc(t('addPresetButton'))}</button>` : ''}
      ${this._cellPanelHtml()}
    </div>`;
  }

  // Popover editing the selected cell
  _cellPanelHtml() {
    const sel = this._cell;
    if (!sel) return '';
    const t = this._loc.t;
    const src = this._source();
    const presets = this._presets();
    const preset = presets.find((l) => l.id === sel.preset) || { id: '', name: '', color: '#9e9e9e', temperature: 19 };
    // A temperature field, in the user's number format, read with either decimal separator;
    // `attr`: data-cell-temp (heating) or data-cell-cool (cooling, empty without a value), with
    // its aria-label
    // Its − and its + move it by the thermostat's step (half a degree for a preset's default)
    const tempInput = (value, attr = 'data-cell-temp', label = t('presetTemperature')) => stepperHtml(this._loc, attr, value, 'cell-step',
      sel.kind === 'thermostat' ? stepOf(this._hass, sel.climate) : 0.5, label);
    let title;
    let body;
    if (sel.kind === 'thermostat') {
      title = t('presetFor', { preset: preset.name, name: this._name(sel.climate) });
      const explicit = src.mapping(sel.climate)[preset.id] || {};
      const st = this._hass.states[sel.climate];
      // The thermostat's presets, the one named like this preset (what "default" uses) first
      const own = ((st && st.attributes.preset_modes) || []).map(String)
        .filter((p) => !MANUAL_PRESETS.includes(p.toLowerCase()))
        .sort((a, b) => (b === preset.id) - (a === preset.id));
      // What "default" gives: the thermostat's own preset of the same name (when the "use the
      // thermostats' presets" option allows it), else the preset's default temperature
      const defaults = this._cellDefaults(sel.climate, preset);
      const degrees = (value) => `${this._loc.number(value)}°`;
      // An air conditioner that only cools: no heating value. Its own preset, or a cooling
      // temperature
      const coolOnly = coolsOnly(this._hass, sel.climate);
      const ownName = (p) => ownPresetName(this._hass, sel.climate, p, this._loc);
      // What the default gives: when cooling on a unit that only cools, else when heating
      const defaultTemperature = coolOnly ? this._coolPresetTemperature(sel.climate, defaults) : this._presetTemperature(sel.climate, defaults);
      const defaultOwn = coolOnly ? defaults.cool_preset_mode : defaults.preset_mode;
      const defaultText = defaultOwn
        ? `${t('cellOwnPreset', { preset: ownName(defaultOwn) })}${defaultTemperature != null ? `, ${degrees(defaultTemperature)}` : ''}`
        : defaultTemperature != null ? degrees(defaultTemperature) : t(coolOnly ? 'notWhenCooling' : 'notWhenHeating');
      // One question, three answers: the default, one of the thermostat's own presets, or a
      // temperature. The cell opens on what is stored; using a row's field chooses the row
      const choice = 'preset_mode' in explicit ? 'own' : 'temperature' in explicit ? 'temperature' : 'default';
      const temp = 'temperature' in explicit ? explicit.temperature
        : this._presetTemperature(sel.climate, this._targetOf(sel.climate, preset)) ?? preset.temperature ?? 19;
      const radio = (name, checked) => (value, label, field = '', cls = '') => `<label class="pv-row${cls}"><input type="radio" name="${name}" value="${value}"${checked === value ? ' checked' : ''}>
          <span${cls === ' pv-cooldefault-row' ? ' class="pv-cooldefault"' : ''}>${esc(label)}</span>${field ? `<span class="pv-field">${field}</span>` : ''}</label>`;
      const picked = own.includes(explicit.preset_mode) ? explicit.preset_mode : own[0];
      const options = own.map((p) => `<option value="${esc(p)}"${picked === p ? ' selected' : ''}>${esc(ownName(p))}</option>`).join('');
      const reversible = isReversible(this._hass, sel.climate);
      const cool = explicit.cool_temperature;
      // The cooling field opens on what the thermostat gets: its own value, else the default
      const coolDefault = this._coolPresetTemperature(sel.climate, defaults);
      // Empty (its own preset's temperature is not known): the preset's cooling temperature, as a hint
      const coolHint = preset.cool_temperature != null ? ` placeholder="${esc(this._loc.number(preset.cool_temperature))}"` : '';
      const coolField = tempInput(cool ?? coolDefault, `data-cell-cool${coolHint}`, t('temperatureCoolAria'));
      // Only cooling: one question, the default, one of its own presets, or a temperature
      const heatChoice = coolOnly && cool != null ? 'cool' : choice;
      const row = radio('cell-choice', heatChoice);
      const rows = row('default', t('presetAuto', { value: defaultText }))
        + (own.length ? row('own', t('cellOwn'), `<select data-cell-preset aria-label="${esc(t('ownPreset'))}">${options}</select>`) : '')
        + (coolOnly ? row('cool', t('presetTemperature'), coolField, ' pv-cool')
          : row('temperature', t('presetTemperature'), tempInput(temp, 'data-cell-temp', reversible ? t('temperatureHeatAria') : t('presetTemperature'))));
      // An air conditioner that heats and cools: the same question when cooling, with the same
      // rows. The default says what the thermostat then gets: "Default (25°)", "Default (its
      // Eco preset, 27°)" or "Not used when cooling"
      const fallback = this._coolFallbackText(sel.climate, preset, 'preset_mode' in explicit ? { preset_mode: explicit.preset_mode } : null);
      const coolRow = radio('cell-cool-choice', cool != null ? 'temperature' : 'default');
      const cooling = !reversible ? '' : `<div class="pv-when">${hvacIcon('cool')}${esc(t('whenCooling'))}</div>
        <div class="pv-choices" role="radiogroup">${coolRow('default', fallback, '', ' pv-cooldefault-row')}${coolRow('temperature', t('presetTemperature'), coolField, ' pv-cool')}</div>`;
      // The fan and the vanes, folded (lot 3)
      const more = moreSettingsHtml(this._hass, sel.climate, this._loc, explicit, null, false, 'data-cell-setting');
      // Its own presets are set on its device (their temperatures, on a Versatile Thermostat)
      const device = own.length ? this._deviceLink(this._deviceOf(sel.climate), t('ownPresetsOnDevice')) : '';
      body = `${reversible ? `<div class="pv-when">${hvacIcon('heat')}${esc(t('whenHeating'))}</div>` : coolOnly ? `<div class="pv-when">${hvacIcon('cool')}${esc(t('whenCooling'))}</div>` : ''}
        <div class="pv-choices" role="radiogroup">${rows}</div>
        ${cooling}
        ${more}
        <div class="capture-row">${captureButtonHtml(this._hass, sel.climate, this._loc)}</div>
        ${device ? `<div class="pv-device">${device}</div>` : ''}`;
      return this._cellPopover(preset, title, body, `<button class="btn primary" data-act="cell-apply">${esc(t('apply'))}</button>`, sel.climate);
    } else {
      const isNew = sel.kind === 'new';
      title = isNew ? t('newPreset') : preset.name;
      if (!isNew && sel.deleting) {
        // Deleting: what replaces it where it is used (schedules, overrides)
        const used = src.usedPresets().includes(preset.id);
        const others = presets.filter((l) => l.id !== preset.id);
        body = `<div class="pv-delete">${esc(t('confirmDeletePreset', { name: preset.name }))}
          ${used ? `<label class="pv-replace">${esc(t('replaceWith'))} <select data-cell-replacement>${others.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('')}</select></label>` : ''}</div>`;
        return this._cellPopover(preset, title, body, `<button class="btn" data-act="cell-delete-cancel">${esc(t('cancel'))}</button>
          <button class="btn danger" data-act="cell-delete-confirm">${esc(t('deletePreset'))}</button>`);
      }
      // With an air conditioner: its temperature when heating and when cooling. With cooling
      // slots, its color when heating and its color when cooling, each on a row with its label.
      // Without: its color, beside its name. An air conditioner whose HVAC mode Chauffage does not
      // control has no cooling slot, and still gets the cooling temperature (#159)
      const cools = this._thermostats.some(({ entity }) => listsMode(this._hass, entity, 'cool'));
      const coolSlots = this._thermostats.some(({ entity }) => listsMode(this._hass, entity, 'cool') && controlsHvac(entity));
      const color = `<input type="color" data-cell-color value="${esc(isNew ? '#9e9e9e' : preset.color)}" title="${esc(t(coolSlots ? 'presetHeatColor' : 'presetColor'))}">`;
      body = `<div class="pv-fields">
          <span>${esc(t('presetName'))}</span>
          <span class="pv-name">${coolSlots ? '' : color}
            <input type="text" data-cell-name value="${esc(isNew ? '' : preset.name)}" placeholder="${esc(t('presetName'))}"></span>
          <span>${esc(t(cools ? 'whenHeating' : 'presetDefaultTemperature'))}</span>${tempInput(isNew ? 19 : preset.temperature, 'data-cell-temp', t(cools ? 'temperatureHeatAria' : 'presetTemperature'))}
          ${cools ? `<span>${esc(t('whenCooling'))}</span>${tempInput(isNew ? null : preset.cool_temperature, 'data-cell-cool', t('temperatureCoolAria'))}` : ''}
          ${coolSlots ? `<span>${esc(t('presetHeatColor'))}</span><span class="pv-name">${color}</span>
          <span>${esc(t('presetCoolColor'))}</span>
          <span class="pv-name"><input type="color" data-cell-cool-color${preset.cool_color ? ' data-chosen' : ''} value="${esc(coolColor(isNew ? { color: '#9e9e9e' } : preset))}" title="${esc(t('presetCoolColor'))}"></span>` : ''}
        </div>
        <div class="muted">${esc(t('defaultHelp'))}</div>`;
      if (!isNew && presets.length > 1) {
        return this._cellPopover(preset, title, body, `<button class="btn danger pv-del" data-act="cell-delete">${esc(t('deleteMenu'))}</button>
          <button class="btn primary" data-act="cell-apply">${esc(t('apply'))}</button>`);
      }
    }
    return this._cellPopover(sel.kind === 'new' ? null : preset, title, body,
      `<button class="btn primary" data-act="cell-apply">${esc(t('apply'))}</button>`, sel.kind === 'thermostat' ? sel.climate : null);
  }

  // Popover of a cell, placed under it by _placeEditor() after rendering; a thermostat's title
  // opens it
  _cellPopover(preset, title, body, buttons, climate = null) {
    const t = this._loc.t;
    const dot = preset ? `<i class="pv-dot" style="background:${preset.color}"></i>` : '';
    const heading = climate ? `${esc(preset.name)} · ${this._moreInfoLink(climate)}` : esc(title);
    return `<div class="editor cell-ed" data-panel="cell">
      <div class="ed-head"><strong>${dot}${heading}</strong>
        <button class="btn icon close" data-act="cell-close" title="${esc(t('close'))}">✕</button></div>
      <div class="ed-body">${body}
        ${this._cellError ? `<div class="pv-error">${esc(this._cellError)}</div>` : ''}</div>
      <div class="ed-actions pv-foot">${buttons}</div>
    </div>`;
  }

  async _cellAction(act, ds, el) {
    const root = this.shadowRoot;
    if (act === 'cell') {
      const same = this._cell && this._cell.kind === ds.kind && this._cell.preset === ds.preset && (this._cell.climate || '') === (ds.climate || '');
      this._cell = same ? null : { kind: ds.kind, preset: ds.preset, climate: ds.climate };
      this._cellError = null;
      return this._render();
    }
    this._cellError = null;
    const sel = this._cell;
    if (act === 'cell-close' || !sel) { this._cell = null; return this._render(); }
    if (act === 'cell-delete' || act === 'cell-delete-cancel') {
      sel.deleting = act === 'cell-delete';
      return this._render();
    }
    const input = root.querySelector('[data-cell-temp]');
    const cool = root.querySelector('[data-cell-cool]');
    if (act === 'cell-step') { // the field of the row of the button tapped: heating or cooling
      const field = (el && el.closest('.pv-temp') || root).querySelector('input') || input;
      // An empty field starts from a usual temperature for its HVAC mode: 25° when cooling,
      // 19° when heating. Never from the other field: a tap on − gave a cooling setpoint of 19,5°
      const typed = parseDecimal(field.value);
      const from = Number.isFinite(typed) ? typed : field === cool ? 25 : 19;
      const next = Math.round((from + Number(ds.delta)) * 100) / 100;
      field.value = this._loc.number(sel.kind === 'thermostat' ? fitTemperature(this._hass, sel.climate, next) : next);
      this._cellChooseField(field === cool);
      return undefined;
    }
    if (act === 'capture') { // the thermostat's current state fills the fields; OK saves (lot 3)
      this._captureCell(sel.climate);
      return undefined;
    }
    const src = this._source();
    // `cooling`: its cooling temperature and its cool color, when it has them (presetsOf)
    const presets = presetsOf(src, this._loc).map(({ id, name, color, temperature, ...cooling }) => (
      { id, name, color, temperature: temperature === undefined ? 19 : temperature, ...cooling }));
    const value = (sel2) => { const el = root.querySelector(sel2); return el ? el.value : ''; };
    // The cool color is stored only when the user chose one that is not the derived one: a
    // preset without one keeps following its color
    // Either temperature can be empty: the preset is then not used in that HVAC mode. Without
    // an air conditioner, the popover has no cooling field: the cooling temperature stays
    const edited = (l) => {
      const { cool_color: _, cool_temperature: kept, ...rest } = l;
      const color = value('[data-cell-color]');
      const coolField = root.querySelector('[data-cell-cool-color]');
      const coolColorChosen = coolField ? (coolField.hasAttribute('data-chosen') && coolField.value !== derivedCoolColor(color) ? coolField.value : null) : l.cool_color;
      const number = (field) => (Number.isFinite(parseDecimal(field.value)) ? parseDecimal(field.value) : null);
      const coolTemperature = cool ? number(cool) : kept ?? null;
      return { ...rest, name: value('[data-cell-name]').trim(), color, temperature: number(input),
        ...(coolTemperature != null ? { cool_temperature: coolTemperature } : {}), ...(coolColorChosen ? { cool_color: coolColorChosen } : {}) };
    };
    try {
      if (sel.kind === 'thermostat') {
        // The row chosen: the default (nothing stored), one of its own presets, or a temperature;
        // then a cooling setpoint, a fan and vanes when they are set
        // A temperature is stored as the thermostat takes it, on its step: the cell shows what
        // is stored
        const choice = value('.cell-ed input[name="cell-choice"]:checked');
        const coolChoice = value('.cell-ed input[name="cell-cool-choice"]:checked');
        const target = {};
        if (choice === 'own') target.preset_mode = value('[data-cell-preset]');
        else if (choice === 'temperature') {
          if (!Number.isFinite(parseDecimal(input.value))) return undefined;
          target.temperature = fitTemperature(this._hass, sel.climate, parseDecimal(input.value));
        }
        if (cool && (choice === 'cool' || coolChoice === 'temperature')) {
          if (!Number.isFinite(parseDecimal(cool.value))) return undefined;
          target.cool_temperature = fitTemperature(this._hass, sel.climate, parseDecimal(cool.value));
        }
        for (const attr of SETTING_ATTRS) if (value(`[data-cell-setting="${attr}"]`)) target[attr] = value(`[data-cell-setting="${attr}"]`);
        // Its own preset of the same name, chosen by hand: the default, so nothing more is stored
        const preset = presets.find((l) => l.id === sel.preset);
        const defaults = this._cellDefaults(sel.climate, preset);
        if (target.preset_mode && target.preset_mode === defaults.preset_mode) delete target.preset_mode;
        const mapping = { ...src.mapping(sel.climate) };
        if (Object.keys(target).length) mapping[sel.preset] = target; else delete mapping[sel.preset];
        // The same as what is stored (the default kept): nothing to send
        if (JSON.stringify(mapping) !== JSON.stringify(src.mapping(sel.climate))) await src.setMapping(sel.climate, mapping);
      } else if (sel.kind === 'new') {
        await src.setPresets([...presets, edited({})], {});
      } else if (act === 'cell-delete-confirm') {
        const replacement = value('[data-cell-replacement]');
        await src.setPresets(presets.filter((l) => l.id !== sel.preset), replacement ? { [sel.preset]: replacement } : {});
      } else {
        // A temperature that the weeks use stays: its slots would have nothing to send
        const old = presets.find((l) => l.id === sel.preset);
        const next = edited(old);
        const lost = [['heat', 'temperature'], ['cool', 'cool_temperature']]
          .find(([mode, key]) => old[key] != null && next[key] == null && this._usedIn(old.id, mode));
        if (lost) {
          this._cellError = this._loc.t(lost[0] === 'cool' ? 'presetUsedCooling' : 'presetUsedHeating');
          return this._render();
        }
        await src.setPresets(presets.map((l) => (l.id === sel.preset ? next : l)), {});
      }
      this._cell = null;
      this._msg = this._loc.t('saved');
    } catch (err) {
      this._msg = errorText(this._loc.t, err);
    }
    return this._render();
  }

  // Opens HA's standard more-info dialog (same mechanism as the built-in tiles)
  _openMoreInfo(entityId) {
    openMoreInfo(this, entityId);
  }

  _moreInfoLink(climate) {
    return entityLinkHtml(climate, this._name(climate), this._loc.t('openThermostat'));
  }

  _deviceLink(id, label = this._loc.t('device')) {
    return deviceLinkHtml(this._hass, id, label);
  }

  _deviceOf(entity) {
    return deviceOf(this._hass, entity);
  }

  // The names shown, invisible, in every cell of the names column: each row sizes the column on
  // the longest one, so that all rows (separate grids) have the same column
  _nameSizer() {
    const layers = this._source().layers(this._schedule).map((l) => `<span class="lsize">${esc(l.name)}</span>`).join('');
    return `<span class="sizer" aria-hidden="true">${this._shown.map((c) => `<span>${esc(this._name(c))}</span>`).join('')}${layers}</span>`;
  }

  // Plain click: shows only this thermostat. "Plusieurs" mode or Ctrl/Shift+click: adds / removes it.
  _toggleShown(climate, additive) {
    const order = this._thermostats.map((t) => t.entity);
    if (!additive) {
      this._shown = [climate];
      this._focus = climate;
    } else if (this._shown.includes(climate)) {
      if (this._shown.length === 1) return;
      this._shown = this._shown.filter((c) => c !== climate);
    } else {
      this._shown = order.filter((c) => c === climate || this._shown.includes(c));
      this._focus = climate;
    }
    this._saveShown();
    this._render();
  }

  // Cuts the slot at a time of day: the piece from there to the slot's end is selected. `fit`: the cut is moved a step away from both ends of the
  // slot under the pointer, so a tap on a short slot, which a finger cannot aim within, cuts it
  // too. Otherwise a cut less than a step away from a slot's end is refused
  _split(climate, day, m, fit = false) {
    const segs = this._week(climate)[day];
    const step = this._config.step;
    if (!fit) m = this._snap(m);
    let idx = 0;
    segs.forEach((s, i) => { if (s.start <= m) idx = i; });
    const s = segs[idx];
    const end = idx < segs.length - 1 ? segs[idx + 1].start : DAY_MIN;
    // A slot of one step is not cut
    if (!Number.isFinite(m) || end - s.start < 2 * step) return;
    if (fit) m = Math.max(s.start + step, Math.min(end - step, this._snap(m)));
    if (m < s.start + step || m > end - step) return;
    // The piece is like the slot it is cut from: its preset, its HVAC mode, its fan and its
    // vanes. Its popover opens, and the user says what the piece is (see _settle)
    segs.splice(idx + 1, 0, { ...clone(s), start: m, cut: true });
    this._commit(climate, day, m);
  }

  // The HVAC mode a new slot on a preset takes in an off slot or in a fan-only slot: the one of
  // the slot on a preset before it in the day. Null without one: the thermostat's default (heat)
  _modeBefore(climate, segs, idx) {
    for (let i = idx - 1; i >= 0; i -= 1) if (!hasNoPreset(segs[i])) return slotModeOn(this._hass, climate, segs[i]);
    return null;
  }

  // The settings a piece cut out of a slot keeps: all of them, its heat or cool too. Out of an
  // off slot or of a fan-only slot, the piece is on a preset: it keeps the fan and the vanes of
  // a fan-only slot, and takes the HVAC mode of the slot on a preset before it
  _pieceSettings(climate, segs, idx) {
    const s = segs[idx];
    if (!hasNoPreset(s)) return s.settings;
    const mode = this._modeBefore(climate, segs, idx);
    return { ...pieceSettings(s), ...(mode ? { hvac_mode: mode } : {}) };
  }

  // Every heating or cooling slot of a thermostat's week, in the schedule shown, set to heat or
  // to cool (the week's menu): an edit like the others, saved with Save. The other slots stay
  // as they are: heat/cool, dry, auto, fan only and off
  _setWeekHvac(climate, mode) {
    if (!slotModesOf(this._hass, climate).includes(mode)) return;
    const week = this._week(climate);
    const switched = (slot) => !hasNoPreset(slot) && slotModeOn(this._hass, climate, slot) !== 'heat_cool';
    for (let d = 0; d < 7; d += 1) {
      week[d] = joined(week[d].map((slot) => (switched(slot) ? slotOf(slot.start, slot.preset, { ...airSettings(slot), hvac_mode: mode }) : slot)));
    }
    this._sel = null;
    this._focus = climate;
    this._dirty = true;
    this._msg = this._loc.t('weekAllDone', { name: this._name(climate), mode: this._loc.t(mode === 'cool' ? 'slotCool' : 'slotHeat') });
    this._render();
  }

  // The selected slot changed (#91) into what `change` makes of it: off, fan only, a preset, an
  // HVAC mode. Each slot is independent: no other slot changes
  _changeSlot(climate, day, idx, change) {
    const segs = this._week(climate)[day];
    const s = segs && segs[idx];
    if (!s) return;
    const changed = change(s);
    // An HVAC mode the thermostat cannot follow is not kept on the slot the user changes
    segs[idx] = slotMode(changed) ? slotOn(this._hass, climate, changed) : changed;
    if (s.cut) segs[idx].cut = true; // still the piece the card cut
    // The preset the slot had before an HVAC mode without one: given back if the user comes
    // back to heat or cool while the popover is open
    this._trial = { climate, day, schedule: this._schedule, start: s.start, preset: s.preset || this._triedPreset(climate, day, s) };
    this._commit(climate, day, s.start);
  }

  _triedPreset(climate, day, slot) {
    const trial = this._trial;
    return trial && trial.climate === climate && trial.day === day && trial.schedule === this._schedule && trial.start === slot.start ? trial.preset : null;
  }

  // The presets a thermostat can use in an HVAC mode: those with a value for it there
  _presetsIn(climate, mode) {
    return this._presets().filter((l) => presetModes(this._targetOf(climate, l)).includes(mode)).map((l) => l.id);
  }

  // The selected slot set to an HVAC mode (the first row). Off, fan only, dry and auto have no
  // preset. Heat, cool and heat/cool keep the slot's preset when it has a value for that HVAC
  // mode. Else a preset that has one: the preset of the nearest slot on a preset, else eco,
  // else the first one, and rather one that keeps the slot apart from its neighbors. The HVAC
  // mode the slot already runs in on this thermostat changes nothing
  _setSlotMode(climate, day, idx, mode) {
    const segs = this._week(climate)[day];
    const s = segs && segs[idx];
    if (!s || !HVAC_ORDER.includes(mode)) return;
    if (NO_PRESET_MODES.includes(mode)) {
      if (slotMode(s) !== mode) this._changeSlot(climate, day, idx, (slot) => noPresetSlot(slot, mode));
      return;
    }
    if (!hasNoPreset(s) && slotModeOn(this._hass, climate, s) === mode) return;
    const offered = this._presetsIn(climate, mode);
    const made = (preset) => slotOf(s.start, preset, { ...airSettings(s), hvac_mode: mode });
    let preset = !hasNoPreset(s) && offered.includes(s.preset) ? s.preset : null;
    // The preset the slot had before the user tried an HVAC mode without one
    const tried = this._triedPreset(climate, day, s);
    if (!preset && offered.includes(tried)) preset = tried;
    if (!preset) {
      const near = [...segs.slice(0, idx).reverse(), ...segs.slice(idx + 1)].find((slot) => !hasNoPreset(slot));
      const candidates = [near && near.preset, 'eco', ...offered].filter((id) => offered.includes(id));
      const merges = (id) => [segs[idx - 1], segs[idx + 1]].some((n) => n && sameSlot(slotOn(this._hass, climate, n), made(id)));
      preset = candidates.find((id) => !merges(id)) || candidates[0];
    }
    if (!preset) return;
    this._changeSlot(climate, day, idx, () => made(preset));
  }

  // A fan or swing setting of the selected slot (#91, lot 3): a value, or null (the default)
  _setSlotSetting(climate, day, idx, attr, value) {
    const slot = (this._week(climate)[day] || [])[idx];
    // The value it already has: nothing to save
    if (!slot || ((slot.settings || {})[attr] || null) === (value || null)) return;
    this._changeSlot(climate, day, idx, (s) => {
      const next = { ...(s.settings || {}) };
      if (value) next[attr] = value; else delete next[attr];
      return withSettings(s, slotSettings(next));
    });
  }

  // A day's slots for another thermostat (#91): each slot as it runs there, without the fan and
  // the vanes it does not list. A slot without a preset whose HVAC mode it does not list (off,
  // fan only) is left out: the slot before it goes on. `dropped` names what was left out, in a
  // fixed order: "Cool", "Fan only", "Fan". An HVAC mode only added (a heater's day on an air
  // conditioner) is not something left out
  _adapted(segs, climate) {
    const { modes } = hvacModesOf(this._hass, climate);
    const options = settingOptionsOf(this._hass, climate);
    const left = new Set();
    const out = [];
    for (const { cut: _, ...s } of segs) {
      const mode = slotMode(s);
      // An HVAC mode the thermostat does not list, or any when Chauffage does not control it (#159)
      if (hasNoPreset(s) && ((modes && !modes.includes(mode)) || !controlsHvac(climate))) { left.add(MODE_LABELS[mode]); continue; }
      const settings = { ...(s.settings || {}) };
      for (const attr of SETTING_ATTRS) {
        if (attr in settings && !(options[attr] || []).includes(settings[attr])) { delete settings[attr]; left.add(SETTING_LABELS[attr]); }
      }
      const slot = slotOn(this._hass, climate, withSettings(s, slotSettings(settings)));
      if (mode && !hasNoPreset(s) && slotMode(slot) !== mode) left.add(MODE_LABELS[mode]);
      out.push(slot);
    }
    const order = ['slotHeat', 'slotCool', 'hvacHeatCool', 'hvacOff', 'hvacFan', 'hvacDry', 'hvacAuto', ...SETTING_ATTRS.map((attr) => SETTING_LABELS[attr])];
    return { segs: joined(out), dropped: order.filter((key) => left.has(key)) };
  }

  // A time typed in the slot editor (minutes), for the slot it was typed for (a tap outside the
  // card may have closed the editor meanwhile)
  _setEdge(edge, minutes, { climate, day, idx }) {
    const segs = this._week(climate)[day];
    if (!segs || !segs[idx]) return;
    const step = this._config.step;
    const endOf = (i) => (i < segs.length - 1 ? segs[i + 1].start : DAY_MIN);
    if (edge === 'start' && idx > 0) {
      const v = Math.min(endOf(idx) - step, this._snap(minutes));
      // A start typed onto the start of a slot before it, or earlier: that slot is removed,
      // instead of being left a step long. At 00:00, the slot is the first one of the day.
      // A time only rounded onto that start removes nothing: the slot starts a step later, as
      // far as a handle can be dragged
      let first = idx;
      while (first > 0 && segs[first - 1].start >= minutes) first -= 1;
      segs.splice(first, idx - first);
      segs[first].start = first === 0 ? 0 : Math.max(segs[first - 1].start + step, v);
      const start = segs[first].start;
      if (first < idx) joinAt(segs, first);
      this._commit(climate, day, start);
    } else if (edge === 'end' && idx < segs.length - 1) {
      // 24:00, or 00:00, is the end of the day
      const typed = minutes === 0 ? DAY_MIN : minutes;
      const v = Math.max(segs[idx].start + step, minutes === 0 ? DAY_MIN : this._snap(minutes));
      // An end typed onto the end of a slot after it, or later: that slot is removed. Not by
      // a time only rounded onto that end: the slot after it keeps a step
      const count = segs.length;
      while (idx + 1 < segs.length && endOf(idx + 1) <= typed) segs.splice(idx + 1, 1);
      if (idx + 1 < segs.length) segs[idx + 1].start = Math.min(v, endOf(idx + 1) - step);
      if (segs.length < count) joinAt(segs, idx + 1);
      this._commit(climate, day, segs[idx].start);
    }
  }

  _copyDay(climate, day, target) {
    const src = this._week(climate)[day];
    const dropped = [];
    if (target === 'others') {
      // Not to a thermostat whose week the user may not edit (a thermostat not scheduled, with Plan)
      this._shown.filter((c) => c !== climate && this._mayEdit(c)).forEach((c) => {
        const fit = this._adapted(clone(src), c);
        dropped.push(...fit.dropped);
        this._week(c)[day] = fit.segs;
        this._spread(c, day);
      });
    } else {
      const targets = { weekdays: [0, 1, 2, 3, 4], weekend: [5, 6], all: [0, 1, 2, 3, 4, 5, 6] }[target];
      if (!targets) return;
      const week = this._week(climate);
      targets.filter((t) => t !== day).forEach((t) => { week[t] = copyOfDay(src); });
    }
    const destination = this._loc.destination(target);
    this._focus = climate;
    this._dirty = true;
    this._msg = this._loc.t('dayCopiedTo', { name: this._name(climate), day: this._rowLabel(day, 'long'), destination }) + this._droppedText(dropped);
    this._render();
  }

  // " · left out: Cool, Fan only", after a copy to a thermostat that cannot follow every slot
  // (#91): what `_adapted` left out, each named once
  _droppedText(dropped) {
    const names = [...new Set(dropped)].map((key) => this._loc.t(key));
    return names.length ? ` · ${this._loc.t('slotsLeftOut', { list: names.join(', ') })}` : '';
  }

  _copyWeek(value) {
    if (!value) return;
    const [climate, schedule] = value.split('|');
    const source = this._focusClimate();
    const dropped = [];
    const week = clone(this._week(source)).map((segs) => {
      const fit = this._adapted(segs, climate);
      dropped.push(...fit.dropped);
      return fit.segs;
    });
    if (!this._data[climate]) this._data[climate] = {};
    this._data[climate][schedule] = week;
    this._dirty = true;
    this._msg = this._loc.t('weekCopiedTo', { source: this._name(source), target: this._name(climate), schedule: this._scheduleName(schedule) })
      + this._droppedText(dropped);
    this._render();
  }

  // A week copied from another card (a thermostat's sheet in the panel): this card's schedule
  // gets it, unsaved, and this card's save bar asks to save it
  _receiveWeek(climate, week, sourceName) {
    if (!this._data[climate]) this._data[climate] = {};
    const dropped = [];
    this._data[climate][this._schedule] = clone(week).map((segs) => {
      const fit = this._adapted(segs, climate);
      dropped.push(...fit.dropped);
      return fit.segs;
    });
    this._dirty = true;
    this._msg = this._loc.t('weekCopiedFrom', { schedule: sourceName }) + this._droppedText(dropped);
    this._render();
  }

  // The day copied, shared by every card of the page and kept across reloads (this browser): read
  // when used, so that a card drawn before the copy, such as another week of a thermostat's sheet
  // in the panel, can paste it. Without the browser's storage, this card's own copy.
  get _clip() {
    try {
      const c = JSON.parse(localStorage.getItem(LS_CLIP));
      if (c && Array.isArray(c.segs) && c.segs.length) return c;
    } catch (e) { /* ignore */ }
    return this._ownClip || null;
  }

  set _clip(clip) {
    this._ownClip = clip;
  }

  _copyToClipboard(climate, day) {
    const segs = copyOfDay(this._week(climate)[day]);
    const label = `${this._name(climate)} · ${this._rowLabel(day, 'long')} (${this._scheduleName(this._schedule)})`;
    // The new copy itself: reading `_clip` back would give the day copied before, still stored
    const clip = { segs, label, src: { climate, schedule: this._schedule, day } };
    this._clip = clip;
    try { localStorage.setItem(LS_CLIP, JSON.stringify(clip)); } catch (e) { /* ignore */ }
    // Also copies as text to the system clipboard (when the browser allows it)
    try {
      if (navigator.clipboard) navigator.clipboard.writeText(`${label} : ${serializeDay(segs).join(', ')}`).catch(() => {});
    } catch (e) { /* ignore */ }
    this._msg = this._loc.t('copied', { label });
    this._render();
  }

  _pasteFromClipboard(climate, day) {
    if (!this._clip) return;
    const fit = this._adapted(clone(this._clip.segs), climate);
    this._week(climate)[day] = fit.segs;
    this._spread(climate, day);
    if (this._sel && this._sel.climate === climate && this._sel.day === day) this._sel = null;
    this._focus = climate;
    this._dirty = true;
    this._msg = this._loc.t('pastedOn', { name: this._name(climate), day: this._rowLabel(day, 'long') }) + this._droppedText(fit.dropped);
    this._render();
  }

  _action(act, ds, el) {
    // What edits the weeks or the schedules needs Plan (canPlan), on a thermostat the user may edit
    const editsWeeks = ['copyweek-menu', 'copy-week', 'copy-day', 'paste-day', 'preset', 'slot-off', 'slot-mode', 'week-hvac', 'insert', 'delete'].includes(act)
      || act.startsWith('fill-') || (act.startsWith('schedule-') && act !== 'schedule-close' && !this._config.view);
    if (editsWeeks && !(this._source().plannable && (!ds.climate || this._mayEdit(ds.climate)))) return undefined;
    if (act === 'copyweek-menu') {
      const card = this.shadowRoot.querySelector('ha-card').getBoundingClientRect();
      const b = el.getBoundingClientRect();
      // On the side of the button with more room in the window, no taller than that room
      const below = window.innerHeight - b.bottom;
      const right = card.right - b.right;
      this._copyWeekMenu = this._copyWeekMenu ? null : below > b.top
        ? { top: b.bottom - card.top + 4, right, maxHeight: below - 16 }
        : { bottom: card.bottom - b.top + 4, right, maxHeight: b.top - 16 };
      return this._render();
    }
    if (act === 'copy-week') {
      this._copyWeekMenu = null;
      return this._copyWeek(`${ds.climate}|${ds.schedule}`);
    }
    if (act === 'menu') {
      const card = this.shadowRoot.querySelector('ha-card').getBoundingClientRect();
      const b = el.getBoundingClientRect();
      return this._openMenu(ds.climate, Number(ds.day), b.bottom - card.top + 4, card.right - b.right, b.top - card.top - 4);
    }
    this._menu = null;
    if (act === 'edit-row') {
      this._expanded = { climate: ds.climate, day: Number(ds.day) };
      this._sel = null;
      return this._render();
    }
    if (act === 'toggle-row') {
      this._expanded = this._isOpen(ds.climate, Number(ds.day)) ? null : { climate: ds.climate, day: Number(ds.day) };
      this._sel = null;
      this._lsel = null;
      return this._render();
    }
    if (act === 'layer-close') {
      this._lsel = null;
      return this._render();
    }
    if (act === 'layer-preset' || act === 'layer-delete') {
      const { climate, layer, day, idx } = this._lsel;
      const blocks = this._layerBlocks(climate, layer, day);
      if (act === 'layer-preset') blocks[idx].preset = ds.preset;
      else { blocks.splice(idx, 1); this._lsel = null; }
      return this._layerCommit(climate, layer, day);
    }
    if (act.startsWith('schedule-')) return this._scheduleAction(act, ds, el);
    if (act.startsWith('fill-')) return this._copyDay(ds.climate, Number(ds.day), act.slice(5));
    if (act === 'week-hvac') return this._setWeekHvac(ds.climate, ds.mode);
    if (act === 'pause' || act === 'resume') {
      this._thMore = null;
      return this._setPaused(ds.climate, act === 'pause');
    }
    if (act === 'thermostat-more') {
      // Under its button, as the row menu
      const card = this.shadowRoot.querySelector('ha-card').getBoundingClientRect();
      const b = el.getBoundingClientRect();
      const m = this._thMore;
      this._thMore = m && m.climate === ds.climate ? null
        : { climate: ds.climate, top: b.bottom - card.top + 4, right: card.right - b.right };
      this._forgetAsk = null;
      return this._render();
    }
    if (act === 'thermostat-forget' || act === 'thermostat-forget-cancel') {
      this._forgetAsk = act === 'thermostat-forget' ? ds.climate : null;
      return this._render();
    }
    if (act === 'thermostat-forget-confirm') {
      this._thMore = null;
      return this._forget(ds.climate);
    }
    if (act === 'thermostat-add') {
      // Scheduled with the week of a new schedule in every schedule (as a thermostat added to a card)
      const climate = this.shadowRoot.querySelector('[data-add-climate]').value;
      return this._call((src) => src.saveWeeks({ [climate]: {} }, null, { [climate]: null }));
    }
    if (act === 'override-new') { // today's row menu: set a temporary setpoint
      this._sel = null;
      this._overrideSel = { climate: ds.climate, create: true };
      return this._render();
    }
    if (act.startsWith('override-')) {
      const c = this._overrideSel && this._overrideSel.climate;
      const d = c && this._overrides()[c];
      if (act === 'override-step' && c) return stepOverrideTemperature(el, this._hass, c, this._loc);
      // Without an override, a preset or an HVAC mode sets one: the rest closes the popover
      const sets = ['override-preset', 'override-off', 'override-mode'].includes(act);
      if (act === 'override-close' || !c || (!d && !sets)) { this._overrideSel = null; return this._render(); }
      if (act === 'override-add') return this._setOverrideEnd(c, endMovedBy(d.end, Number(ds.min)));
      const changed = nextOverride(act, ds, d, this._source(), c, this._hass);
      return changed && this._sendOverride(c, changed === RESUME ? null : changed);
    }
    if (act === 'cell' || act.startsWith('cell-') || (act === 'capture' && this._cell)) return this._cellAction(act, ds, el);
    if (act.startsWith('rule-') || act.startsWith('rules-')) return this._rulesAction(act, ds);
    if (act.startsWith('layerlist-')) return this._layerListAction(act, ds);
    if (act === 'save') return this._save();
    if (act === 'cancel') return this._discard();
    if (act === 'copy-day') return this._copyToClipboard(ds.climate, Number(ds.day));
    if (act === 'paste-day') return this._pasteFromClipboard(ds.climate, Number(ds.day));
    if (act === 'activate-schedule') {
      if (this._schedEd) {
        this._schedEd = null; // from a schedule's ⋮ menu: closed at once, as after every action
        this._render();
      }
      return this._activateSchedule(ds.schedule || this._schedule);
    }
    if (act === 'multi-sel') {
      this._multiSel = !this._multiSel;
      // Turned on while every room is shown: the first room tapped starts the choice, the next
      // ones add to it. Removing rooms one by one from all of them is not what "several" asks
      this._multiFresh = this._multiSel && this._shown.length === this._thermostats.length && this._thermostats.length > 1;
      return this._render();
    }
    if (act === 'history') return this._toggleHistory();
    if (act === 'layers-all') {
      this._layersAll = !this._layersAll;
      try { localStorage.setItem(LS_LAYERS, this._layersAll ? '1' : '0'); } catch (e) { /* ignore */ }
      this._lsel = null;
      return this._render();
    }
    if (act === 'group-days') {
      // The history shows each day: grouping the days hides it
      this._groupPref = !this._grouped();
      try { localStorage.setItem(LS_GROUP, this._groupPref ? '1' : '0'); } catch (e) { /* ignore */ }
      this._sel = null;
      return this._history.shown ? this._toggleHistory() : this._render();
    }
    if (act === 'zoom') return this._toggleZoom(ds.climate, Number(ds.day));
    if (act === 'show-all') {
      this._shown = this._thermostats.map((t) => t.entity);
      this._saveShown();
      return this._render();
    }
    if (!this._sel) return;
    const { climate, day, idx } = this._sel;
    const segs = this._week(climate)[day];
    const s = segs[idx];
    const step = this._config.step;
    if (act === 'close') {
      this._sel = null;
      this._render();
    } else if (act === 'preset') {
      // A preset: the slot keeps its fan and vanes, and its heat or cool. An off slot or a
      // fan-only slot takes the HVAC mode of the slot on a preset before it
      this._changeSlot(climate, day, idx, (slot) => slotOf(slot.start, ds.preset, this._pieceSettings(climate, segs, idx)));
    } else if (act === 'slot-off' || act === 'slot-mode') {
      this._setSlotMode(climate, day, idx, act === 'slot-off' ? 'off' : ds.mode);
    } else if (act === 'insert') {
      const end = idx < segs.length - 1 ? segs[idx + 1].start : DAY_MIN;
      // A slot too short for a slot in its middle is cut in two
      if (end - s.start < 3 * step) return this._split(climate, day, s.start + (end - s.start) / 2, true);
      const m1 = this._snap(s.start + (end - s.start) / 3);
      const m2 = this._snap(s.start + (2 * (end - s.start)) / 3);
      if (m1 <= s.start || m2 >= end || m2 <= m1 || m1 - s.start < step) return;
      // The piece in the middle is like the slot, selected: the user says what it is
      segs.splice(idx + 1, 0, { ...clone(s), start: m1, cut: true }, { ...clone(s), start: m2, cut: true });
      this._commit(climate, day, m1);
    } else if (act === 'delete') {
      if (segs.length === 1) return;
      if (idx > 0) { segs.splice(idx, 1); joinAt(segs, idx); }
      else { segs.splice(0, 1); segs[0].start = 0; }
      this._sel = null;
      this._commit(climate, day, null);
    }
  }
}

// What opens in Home Assistant looks like a link, even without a mouse to hover it (every card)
const LINK_STYLE = `
  .mi-link { cursor:pointer; text-decoration:underline dotted; text-underline-offset:3px;
    text-decoration-color:rgba(127,127,127,.6); }
  .mi-link:hover, .mi-link:focus-visible { color:var(--primary-color); text-decoration:underline; }
`;

// A badge: Active, or Paused, which must be seen at a glance (Chauffage sends nothing, the thermostat
// runs by hand)
const BADGE_STYLE = `
  .badge { display:inline-block; padding:1px 8px; border-radius:10px; font-size:12px;
    background:rgba(127,127,127,.18); color:var(--secondary-text-color); }
  .badge.on { background:rgba(67,160,71,.18); color:var(--success-color, #43a047); }
  .badge.paused { background:var(--warning-color, #ffa600); color:#000; font-weight:500; }
`;

// The box of a field typed in: a time field, a number (the more-info block, the settings dialog)

// A time field and its small arrows (the card's popovers, the more-info block). Each arrow takes
// a finger a few pixels beyond its edge, away from the other arrow.
const TIME_FIELD_STYLE = `
  input.time { font-variant-numeric:tabular-nums; }
  .time-field { display:inline-flex; align-items:stretch; vertical-align:middle; }
  /* As wide as the longest time, counted in characters: the padding comes on top */
  .time-field input.time { border-radius:8px 0 0 8px; box-sizing:content-box; height:calc(var(--chauffage-chip-h, 34px) - 2px); padding:0 6px; }
  .time-spin { display:flex; flex-direction:column; }
  .time-step { position:relative; flex:1; width:22px; height:auto; min-height:0; padding:0; border:1px solid var(--divider-color);
    border-left:0; background:none; color:var(--primary-text-color); cursor:pointer;
    display:flex; align-items:center; justify-content:center; }
  .time-step::after { content:''; position:absolute; left:0; right:-8px; }
  .time-step:first-child { border-radius:0 8px 0 0; border-bottom:0; }
  .time-step:first-child::after { top:-8px; bottom:0; }
  .time-step:last-child { border-radius:0 0 8px 0; }
  .time-step:last-child::after { top:0; bottom:-8px; }
  .time-step svg { width:16px; height:16px; fill:currentColor; }
  /* A finger: a − and a +, each as large as a chip, as around a temperature */
  @media (pointer:coarse) {
    .time-spin { flex-direction:row-reverse; }
    .time-step { flex:none; width:var(--chauffage-chip-h, 34px); height:var(--chauffage-chip-h, 34px); font-size:16px; line-height:1; }
    .time-step::after { content:none; }
    .time-step svg { display:none; }
    .time-step[data-time-step="1"]::before { content:'+'; }
    .time-step[data-time-step="-1"]::before { content:'−'; }
    .time-step:first-child { border-radius:0 8px 8px 0; border-bottom:1px solid var(--divider-color); }
    .time-step:last-child { border-radius:0; }
  }
`;

const LAYER_BLOCK_STYLE = `
  /* A layer that applies now, only shown, edited elsewhere. Every block sits on the bottom edge of
     its day. Where blocks collide, the one that wins is in front, and each one behind it is a
     step taller, so that it peeks out above. A day grows a little to hold them, leaving a strip
     of the schedule on top */
  .bar { min-height:calc(var(--count, 0) * 5px + 17px); }
  .layer-block { position:absolute; bottom:0; height:calc(14px + var(--lane) * 5px);
    box-sizing:border-box; overflow:hidden;
    padding:0 5px; border:1px solid rgba(255,255,255,.85); box-shadow:0 1px 2px rgba(0,0,0,.25);
    color:#fff; font-size:10.5px; line-height:1; white-space:nowrap;
    display:flex; align-items:center; text-shadow:0 1px 1px rgba(0,0,0,.3); }
  .layer-block span { overflow:hidden; text-overflow:ellipsis; }
`;

const STYLE = `
  :host { display:block; }
  ha-card { display:block; position:relative; padding:16px; overflow:visible; }
  ha-card.flat { padding:0; background:none; border:none; box-shadow:none; --ha-card-border-width:0; }
  select, input, button { font:inherit; color:var(--primary-text-color); }
  .chips { display:flex; flex-wrap:wrap; gap:6px; }
  .chip { border:1px solid var(--divider-color); background:var(--card-background-color); border-radius:16px;
    padding:6px 12px; cursor:pointer; font-size:.88em; }
  .chip .live { color:var(--secondary-text-color); font-size:.9em; margin-left:2px; }
  .chip.on { background:var(--primary-color); border-color:var(--primary-color); color:var(--text-primary-color,#fff); }
  .chip.on .live { color:inherit; opacity:.85; }
  .chip.paused .live { font-style:italic; }
  .off-note { margin:6px 0; padding:6px 10px; border-radius:8px; font-size:.9em;
    background:rgba(255,152,0,.15); color:var(--primary-text-color); }
  .paused-note { display:flex; align-items:center; flex-wrap:wrap; gap:6px 10px; margin-top:8px; padding:6px 10px;
    border-radius:8px; background:rgba(127,127,127,.12); color:var(--secondary-text-color); font-size:.9em; }
  .paused-note span { flex:1 1 180px; }
  .bar.paused .seg, .bar.unscheduled .seg { opacity:.45; }
  .th-hint { color:var(--secondary-text-color); font-size:.9em; margin:12px 8px 8px; }
  /* The list is a card of its own, as on the integration's page: the first and the last rows touch
     its edges, a line between two rows; the texts and the actions to add one sit outside it */
  .th-list { overflow:hidden; background:var(--ha-card-background, var(--card-background-color));
    border:1px solid var(--ha-card-border-color, var(--divider-color)); /* not the flat card's width: 0 */
    border-radius:var(--ha-card-border-radius, 12px); box-shadow:var(--ha-card-box-shadow, none); }
  .th-row { display:flex; align-items:center; padding-right:8px; cursor:pointer; outline:none; }
  .th-row + .th-row { border-top:1px solid var(--divider-color); }
  .th-main { flex:1 1 auto; min-width:0; display:flex; align-items:center; gap:16px; min-height:48px;
    padding:12px 8px 12px 16px; }
  .th-row:hover, .th-row:focus-visible { background:rgba(127,127,127,.08); }
  .th-row:focus-visible { outline:2px solid var(--primary-color); outline-offset:-2px; }
  .th-icon, .th-chevron { flex:none; color:var(--secondary-text-color); --mdc-icon-size:24px; }
  .th-text { flex:1 1 auto; min-width:0; }
  .th-title { font-size:14px; line-height:22px; color:var(--primary-text-color); overflow-wrap:anywhere; }
  .th-divider { flex:none; align-self:center; width:1px; height:48px; margin:0 4px; background:var(--divider-color); }
  .th-actions { flex:none; display:flex; align-items:center; gap:4px; }
  .icon-btn { flex:none; width:48px; height:48px; border:0; border-radius:50%; background:transparent; cursor:pointer;
    color:var(--secondary-text-color); --mdc-icon-size:24px; display:flex; align-items:center; justify-content:center; padding:0; }
  .icon-btn:hover, .icon-btn:focus-visible, .icon-btn.on { background:var(--secondary-background-color); color:var(--primary-text-color); }
  ${BADGE_STYLE}
  .th-row .badge { margin-left:8px; vertical-align:2px; }
  .th-cards { font-size:12px; line-height:19px; color:var(--secondary-text-color); }
  .th-cards .mi-link { color:inherit; }
  .btn.icon { min-width:36px; padding:6px 8px; }
  .btn.icon.on { border-color:var(--primary-color); color:var(--primary-color); }
  .chip-sep { width:1px; align-self:stretch; margin:2px 2px; background:var(--divider-color); }
  .chip.tool { border-style:dashed; color:var(--secondary-text-color); background:transparent; }
  .chip.tool.on { border-style:solid; border-color:var(--primary-color); color:var(--primary-color); }
  /* A schedule's sheet shows no tab: the same space under the chips */
  .no-tabs { height:12px; }
  .tabs { display:flex; gap:4px; margin:12px 0 10px; padding:3px; border-radius:10px;
    background:var(--secondary-background-color); }
  /* Many schedules: the tabs keep a minimum width and scroll sideways, the "+" stays in place */
  /* --clear: the edge left plain grey under an arrow (with a mouse), then the fade */
  .tabs-wrap { position:relative; display:flex; flex:1; min-width:0; --clear:0px; }
  /* A native scrolling area, without a scrollbar (the fades and the arrows show it) */
  .tabs-scroll { display:flex; gap:4px; flex:1; min-width:0; overflow-x:auto; scrollbar-width:none; }
  .tabs-scroll::-webkit-scrollbar { display:none; }
  /* A fade on each side where schedules are hidden; with a mouse, an arrow over it. Not on a touch
     screen, where a finger scrolls */
  .tabs-wrap.more-right .tabs-scroll { mask-image:linear-gradient(to left, transparent var(--clear), #000 calc(var(--clear) + 32px)); }
  .tabs-wrap.more-left .tabs-scroll { mask-image:linear-gradient(to right, transparent var(--clear), #000 calc(var(--clear) + 32px)); }
  .tabs-wrap.more-left.more-right .tabs-scroll { mask-image:linear-gradient(to right, transparent var(--clear),
    #000 calc(var(--clear) + 32px), #000 calc(100% - var(--clear) - 32px), transparent calc(100% - var(--clear))); }
  @media (hover:hover) { .tabs-wrap { --clear:28px; } }
  /* A plain chevron: the fade to the grey of the tabs behind it gives it its contrast */
  .tab-arrow { position:absolute; top:0; bottom:0; display:flex; align-items:center; justify-content:center;
    width:32px; padding:0; border:0; border-radius:8px; background:transparent; color:var(--secondary-text-color);
    cursor:pointer; --mdc-icon-size:20px; opacity:0; pointer-events:none; transition:opacity .15s; }
  .tab-arrow[data-tabs-scroll="left"] { left:0; }
  .tab-arrow[data-tabs-scroll="right"] { right:0; }
  .tabs-wrap.more-left .tab-arrow[data-tabs-scroll="left"], .tabs-wrap.more-right .tab-arrow[data-tabs-scroll="right"] { opacity:1; pointer-events:auto; }
  .tab-arrow:hover, .tab-arrow:focus-visible { background:var(--card-background-color); color:var(--primary-text-color); }
  @media (hover:none) { .tab-arrow { display:none; } }
  /* A tab is as wide as its name (a long one shrinks with an ellipsis), and grows when there is
     room: a short name leaves no large empty space */
  .tab { flex:1 0 auto; min-width:44px; max-width:180px; border:0; background:transparent; padding:7px 8px;
    border-radius:8px; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .tab.on { background:var(--card-background-color); box-shadow:0 1px 3px rgba(0,0,0,.25); font-weight:600; }
  /* An icon chosen in HA, in the line of the name: the browser aligns it with the text */
  .tab-icon { --mdc-icon-size:18px; display:inline-flex; vertical-align:middle; margin-inline-end:4px; }
  .tab-name { vertical-align:middle; }
  .tab-tool { flex:0 0 auto; border:0; background:transparent; padding:7px 9px; border-radius:8px; cursor:pointer;
    color:var(--secondary-text-color); font-weight:600; }
  .tab-tool:hover { background:var(--card-background-color); }
  .sched-menu { min-width:200px; max-width:260px; }
  .sched-menu .mi small { display:block; font-size:.85em; color:var(--secondary-text-color); }
  .sched-menu .mi.danger:not(:disabled) { color:var(--error-color,#db4437); }
  .sched-menu .mi:disabled { opacity:1; color:var(--secondary-text-color); }
  .sched-form { display:flex; flex-direction:column; gap:8px; padding:4px 14px 8px; font-size:.92em; }
  .sched-form input { padding:6px 8px; border-radius:6px; border:1px solid var(--divider-color);
    background:var(--card-background-color); }
  .sched-btns { display:flex; gap:6px; justify-content:flex-end; }
  .sched-err { color:var(--error-color,#db4437); font-size:.9em; }
  .schedule-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px 12px;
    margin:-4px 0 10px; padding:6px 10px; border-radius:8px; font-size:.88em;
    background:var(--secondary-background-color); color:var(--secondary-text-color); }
  .schedule-bar strong { color:var(--primary-text-color); }
  .btn.small { padding:4px 10px; font-size:.95em; }
  .dot { display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:6px;
    background:var(--success-color,#43a047); vertical-align:middle; }

  /* Grid: day | (name) | bar | tools. Its layout follows the width of the card (a card in a
     column of a dashboard is narrow on a wide screen too) */
  .days { container-type:inline-size; }
  .scale { display:grid; grid-template-columns:var(--day-w) 1fr 28px; gap:8px; align-items:center; }
  .multi .scale { grid-template-columns:var(--day-w) fit-content(100px) 1fr 28px; }
  .dgroup { display:grid; grid-template-columns:var(--day-w) 1fr; gap:8px; align-items:center; margin:7px 0; }
  .multi .dgroup { padding-top:7px; border-top:1px solid var(--divider-color); }
  /* Today stands out among the days and thermostats: its whole row is tinted, with a border on
     each side, thicker on the left. Wider than the row (negative margin, padding minus the
     border) so that its content stays aligned with the other days */
  .dgroup.today { margin-left:-8px; margin-right:-8px; padding:5px 7px 5px 4px; border-radius:6px;
    border:1px solid var(--primary-color); border-left-width:4px; border-top-width:0; border-bottom-width:0;
    background:rgba(3,169,244,.12); background:color-mix(in srgb, var(--primary-color) 12%, transparent); }
  .multi .dgroup.today { padding-top:7px; padding-bottom:7px; }
  .multi .dgroup.today + .dgroup { border-top-color:transparent; }
  .subs { display:flex; flex-direction:column; gap:5px; }
  .sub { display:grid; grid-template-columns:1fr 28px; gap:8px; align-items:center; }
  .multi .sub { grid-template-columns:fit-content(100px) 1fr 28px; }
  .name { font-size:.78em; color:var(--secondary-text-color); overflow:hidden; white-space:nowrap; text-align:right; }
  .name .mi-link { display:block; overflow:hidden; text-overflow:ellipsis; }
  .sizer, .sizer span { display:block; height:0; visibility:hidden; }
  ${LINK_STYLE}
  .chip-open { display:inline-flex; align-items:center; justify-content:center; vertical-align:middle;
    width:24px; height:24px; margin:-4px -8px -4px 2px; border-radius:50%; opacity:.7; cursor:pointer; }
  .chip-open:hover { opacity:1; background:rgba(127,127,127,.25); }
  .chip-open svg { width:15px; height:15px; fill:currentColor; }
  .th-foot { margin:12px 8px 0; font-size:.9em; }
  .th-add { margin:16px 8px 0; }
  /* A schedule's layers, under it, a line on the left holding them together */
  .layer-row, .layer-form, .layer-add { margin-left:36px; padding:8px 10px 8px 14px; border-left:2px solid var(--primary-color); }
  .layer-row { display:grid; grid-template-columns:24px minmax(0, 1fr) 7em 36px; align-items:center; gap:8px; }
  .layer-grip { all:unset; box-sizing:border-box; width:24px; height:32px; display:flex; align-items:center; justify-content:center;
    cursor:grab; touch-action:none; color:var(--secondary-text-color); }
  .layer-grip:focus-visible, .layer-text:focus-visible, .layer-switch:focus-visible { outline:2px solid var(--primary-color); outline-offset:2px; }
  .layer-row.dragging { opacity:.5; }
  .layer-row.drop-before { box-shadow:inset 0 2px 0 var(--primary-color); }
  .layer-row.drop-after { box-shadow:inset 0 -2px 0 var(--primary-color); }
  .layer-text { all:unset; box-sizing:border-box; display:block; min-width:0; cursor:pointer; }
  div.layer-text { cursor:default; }
  .layer-name, .layer-cond { display:block; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
  .layer-row.off .layer-name { text-decoration:line-through; opacity:.55; }
  .layer-row.off .layer-cond { opacity:.55; }
  .layer-cond { font-family:var(--code-font-family,monospace); font-size:.8em; color:var(--secondary-text-color); }
  .layer-state { justify-self:end; white-space:nowrap; }
  /* As Home Assistant's switches */
  .layer-switch { all:unset; box-sizing:border-box; position:relative; width:36px; height:20px; border-radius:10px; cursor:pointer;
    background:var(--disabled-color, #9e9e9e); transition:background .15s; }
  .layer-switch::after { content:''; position:absolute; top:2px; left:2px; width:16px; height:16px; border-radius:50%;
    background:#fff; box-shadow:0 1px 2px rgba(0,0,0,.4); transition:left .15s; }
  .layer-switch[aria-checked="true"] { background:var(--primary-color); }
  .layer-switch[aria-checked="true"]::after { left:18px; }
  .layer-form { display:flex; flex-direction:column; gap:8px; }
  .layer-form label { display:flex; flex-direction:column; gap:3px; font-size:.85em; color:var(--secondary-text-color); }
  .layer-form input, .layer-form textarea { font:inherit; color:var(--primary-text-color); box-sizing:border-box; width:100%;
    padding:6px 8px; border-radius:6px; border:1px solid var(--divider-color); background:var(--card-background-color); }
  .layer-form textarea { font-family:var(--code-font-family,monospace); font-size:.9em; }
  .layer-add { padding-top:4px; }
  .th-add-title { font-weight:500; margin-bottom:8px; }
  .th-add-row { display:flex; gap:8px; align-items:center; }
  .th-add select { flex:1; min-width:0; min-height:36px; }

  .ticks { position:relative; height:16px; font-size:11px; color:var(--secondary-text-color); }
  .ticks span { position:absolute; transform:translateX(-50%); white-space:nowrap; }
  .ticks span:first-child { transform:none; }
  .ticks span:last-child { transform:translateX(-100%); }
  .day { font-size:.9em; color:var(--secondary-text-color); text-align:right; line-height:1.2; }
  .dgroup.today .day { color:var(--primary-color); font-weight:700; }
  .bar { position:relative; height:38px; border-radius:6px; background:var(--secondary-background-color);
    user-select:none; -webkit-user-select:none; }
  .h2 .bar { height:28px; }
  .h3 .bar { height:24px; }
  .seg { position:absolute; top:0; bottom:0; box-sizing:border-box; overflow:hidden; padding:2px 5px;
    color:#fff; font-size:11px; line-height:1.2; white-space:nowrap; cursor:pointer;
    display:flex; flex-direction:column; justify-content:center; text-shadow:0 1px 1px rgba(0,0,0,.25); }
  .multi .seg { flex-direction:row; align-items:center; justify-content:flex-start; gap:5px; font-size:10.5px; }
  .seg.first { border-radius:6px 0 0 6px; }
  .seg.last { border-radius:0 6px 6px 0; }
  .seg.first.last { border-radius:6px; }
  .seg .t { font-weight:600; }
  ${LAYER_BLOCK_STYLE}
  .layer-block { cursor:pointer; }
  .layer-block.idle { opacity:.55; }
  .layer-block.off { opacity:.35; }
  .layer-block.off span { text-decoration:line-through; }
  /* A row of a schedule with layers is only shown until opened */
  .bar.locked .seg { cursor:pointer; }
  .bar.locked .handle { display:none; }
  /* A schedule with layers: a chevron opens a thermostat's row on its layers, one row each, its
     blocks edited, nothing drawn where it has none; a line on the left holds them together */
  .subs.layered .sub { grid-template-columns:18px fit-content(100px) 1fr 28px; }
  .chev { all:unset; box-sizing:border-box; width:18px; height:22px; display:flex; align-items:center; justify-content:center;
    cursor:pointer; color:var(--secondary-text-color); border-radius:4px; transform:rotate(-90deg); transition:transform .15s; }
  .chev svg { width:18px; height:18px; fill:currentColor; }
  .chev.open { transform:none; color:var(--primary-color); }
  .chev:focus-visible { outline:2px solid var(--primary-color); }
  .opened { display:flex; flex-direction:column; gap:4px; }
  /* The line of the current time goes through an open row; its ends stay at the ends of the day */
  .opened > .sub .now { top:-10px; bottom:-10px; }
  .subs > .opened > .sub .now::before, .subs > .opened > .sub .now::after { content:none; }
  .subs > .opened:first-child > .sub:first-child .now { top:-3px; }
  .subs > .opened:last-child > .sub:last-child .now { bottom:-3px; }
  .subs > .opened:first-child > .sub:first-child .now::before { content:''; }
  .subs > .opened:last-child > .sub:last-child .now::after { content:''; }
  .opened > .sub:first-child .name { font-weight:600; color:var(--primary-text-color); }
  .layer-sub .tree { align-self:stretch; justify-self:center; width:2px; margin:-4px 0; background:var(--primary-color); opacity:.5; }
  .lname { font-size:.72em; padding-left:6px; text-align:left; }
  .lname.idle { opacity:.55; }
  .lname.off { opacity:.45; text-decoration:line-through; }
  .sizer .lsize { font-size:.92em; padding-left:6px; }
  .lbar { position:relative; height:20px; border-radius:4px; user-select:none; -webkit-user-select:none;
    background:repeating-linear-gradient(45deg, transparent 0 6px, var(--divider-color, rgba(0,0,0,.12)) 6px 7px),
      var(--secondary-background-color); }
  .lname.off + .lbar, .lname.idle + .lbar { opacity:.6; }
  .lblock { position:absolute; top:0; bottom:0; box-sizing:border-box; border:1px solid rgba(255,255,255,.85); cursor:pointer; }
  .lblock.sel { box-shadow:inset 0 0 0 3px var(--primary-text-color); }
  .lhandle { position:absolute; top:-3px; bottom:-3px; width:14px; margin-left:-7px; z-index:2; cursor:ew-resize; touch-action:none; }
  .lhandle::after { content:''; position:absolute; left:5px; top:4px; bottom:4px; width:4px; border-radius:2px;
    background:#fff; box-shadow:0 0 0 1px rgba(0,0,0,.35); }
  .lhandle .tip { display:none; }
  .lhandle.drag .tip, .lhandle:hover .tip { display:block; }
  /* A label that does not fit is hidden (a time) or ends in "…" (a name), never cut into
     meaningless pieces such as "06:" */
  .seg { container-type:inline-size; }
  .seg .l { min-width:0; overflow:hidden; text-overflow:ellipsis; }
  @container (max-width:38px) { .seg .t { visibility:hidden; font-size:0; } }
  @container (max-width:44px) { .seg .l { visibility:hidden; } }
  .h12 .seg .t { white-space:nowrap; }
  @container (max-width:56px) { .h12 .seg .t { visibility:hidden; font-size:0; } }
  /* A time with a marker needs more room: hidden sooner, so the marker is never cut. A hidden
     time takes no room (font-size:0): its marker stays in sight */
  @container (max-width:54px) { .seg.marked .t { visibility:hidden; font-size:0; } }
  @container (max-width:72px) { .h12 .seg.marked .t { visibility:hidden; font-size:0; } }
  /* With several thermostats, the time and the name share one line. On a slot without a
     preset, the name wins: "⏻ Off", not "00:00 ⏻ O…" */
  @container (max-width:96px) { .multi .seg.word .t { visibility:hidden; font-size:0; } }
  .seg.sel { box-shadow:inset 0 0 0 3px var(--primary-text-color); z-index:1; }
  /* A slot's markers (#91), on the time's line ("00:00 ⏻"): the icon of its HVAC mode (off, fan
     only, cool, heat), and a mark when the slot sets the fan or the vanes. They stay even when
     the time is hidden, down to a 20 px wide segment; an off slot is grey */
  .seg .t ha-icon { --mdc-icon-size:12px; width:12px; height:12px; vertical-align:-2px; visibility:visible; }
  .seg .t:not(:empty) ha-icon { margin-left:3px; }
  .seg .t.alone ha-icon { --mdc-icon-size:14px; width:14px; height:14px; margin-left:0; }
  .seg.off { color:#fff; }
  ${FAN_STYLE}
  .legend .legend-off ha-icon, .legend .legend-mode ha-icon { --mdc-icon-size:14px; width:14px; height:14px; display:flex; flex:none; }
  /* A preset's cool color, next to its heat color */
  .legend i.cool { margin-left:-2px; }
  /* A swatch with its mark, a flame or a snowflake: the icon in white */
  .legend i.mk { display:inline-flex; align-items:center; justify-content:center; color:#fff; }
  .legend i.mk ha-icon { --mdc-icon-size:10px; width:10px; height:10px; display:flex; }
  .legend .cv { display:inline-flex; align-items:center; }
  .legend .cv ha-icon { --mdc-icon-size:12px; width:12px; height:12px; display:flex; }
  /* The fan and the vanes of a slot (#91, lot 3), folded behind a summary that looks like a
     button, with a chevron; the summary may wrap; the capture button on its own line */
  details.more summary { cursor:pointer; list-style:none; display:flex; align-items:center; gap:6px; min-height:36px;
    padding:0 10px; border:1px solid var(--divider-color); border-radius:8px; font-size:.9em; box-sizing:border-box; }
  details.more summary::-webkit-details-marker { display:none; }
  details.more summary > span { flex:1; min-width:0; overflow-wrap:anywhere; }
  details.more summary ha-icon { --mdc-icon-size:18px; width:18px; height:18px; flex:none; transition:transform .15s; }
  details.more[open] summary ha-icon { transform:rotate(180deg); }
  .more-rows { display:flex; flex-direction:column; gap:var(--chauffage-row-gap); margin-top:var(--chauffage-row-gap); }
  .more-rows.direct { margin-top:0; }
  .more-row > span { flex:none; }
  .more-row select, .pv-row select { min-width:0; text-overflow:ellipsis; }
  .capture-row { display:flex; }
  /* The icon of "Copy from the thermostat" on the line of its text */
  .btn.capture ha-icon { --mdc-icon-size:16px; width:16px; height:16px; display:flex; flex:none; }
  .pv-error { font-size:.9em; color:var(--error-color,#db4437); }
  tr.target th.name, tr.target td { background:rgba(127,127,127,.14); background:color-mix(in srgb, var(--primary-color) 14%, transparent); }
  /* "🔥 20° · ❄ 25°": each icon on the line of its number, and the same gap on both sides of "·" */
  .pv-val .m ha-icon, .pv-default .m ha-icon { --mdc-icon-size:14px; width:14px; height:14px; vertical-align:-2px; margin:0 2px 0 0; }
  .pv-val .m.tuned ha-icon { margin:0 0 0 4px; }
  /* Read-only weeks (the access level): a slot opens nothing */
  .bar.ro .seg { cursor:default; }
  .seg.movable { cursor:grab; }
  .seg.movable:active { cursor:grabbing; }
  .seg.movable.sel { touch-action:pan-y; } /* by touch, the selected slot slides sideways */
  .handle { position:absolute; top:-3px; bottom:-3px; width:18px; margin-left:-9px; z-index:2;
    cursor:ew-resize; touch-action:pan-y; } /* a vertical swipe scrolls the page (#67) */
  .handle::after { content:''; position:absolute; left:7px; top:3px; bottom:3px; width:4px; border-radius:2px;
    background:#fff; box-shadow:0 0 0 1px rgba(0,0,0,.4); }
  .tip { display:none; position:absolute; bottom:100%; left:50%; transform:translate(-50%,-2px); z-index:4;
    padding:2px 6px; border-radius:4px; font-size:11px; white-space:nowrap;
    background:var(--primary-text-color); color:var(--card-background-color); }
  /* Between two slots alike: faded and dashed, the mark of a cut the user made */
  .handle.same::after { opacity:.55; background:repeating-linear-gradient(to bottom, #fff 0 4px, transparent 4px 7px); box-shadow:none; }
  .handle:hover .tip, .handle.drag .tip { display:block; }
  .chip.tool.loading { animation:chauffage-pulse 1s ease-in-out infinite; }
  @keyframes chauffage-pulse { 50% { opacity:.4; } }
  /* Measured temperature (white) and setpoint applied (yellow, with a shadow, over it and the
     handles) of the last 7 days */
  .history { position:absolute; left:0; top:0; width:100%; height:100%; z-index:2; pointer-events:none; overflow:hidden; }
  .history path { fill:none; vector-effect:non-scaling-stroke; }
  .history .measured { stroke:#fff; stroke-width:1.5; stroke-linejoin:round; stroke-linecap:round; shape-rendering:geometricPrecision; }
  .history.setpoint { filter:drop-shadow(0 1px 1px rgba(0,0,0,.7)); }
  /* A day shown larger: its scale in degrees, the readout under the mouse or the finger (the bar
     slides with the finger instead of scrolling the page sideways) */
  ha-card .bar.zoom { height:180px; touch-action:pan-y; }
  .bar.zoom .seg { justify-content:flex-start; align-items:flex-start; padding-top:4px; }
  .bar.zoom .yaxis { position:absolute; inset:0; z-index:1; pointer-events:none; }
  .bar.zoom .yaxis i { position:absolute; left:0; right:0; border-top:1px dashed rgba(255,255,255,.35); }
  .bar.zoom .yaxis span { position:absolute; right:4px; transform:translateY(-100%); font-size:11px; color:#fff;
    text-shadow:0 1px 2px rgba(0,0,0,.8); }
  .bar.zoom .cross { position:absolute; top:0; bottom:0; width:1px; z-index:4; background:rgba(255,255,255,.8); pointer-events:none; }
  .bar.zoom .readout { position:absolute; bottom:4px; z-index:4; margin-left:6px; padding:2px 6px; border-radius:4px;
    font-size:12px; white-space:nowrap; pointer-events:none; background:rgba(0,0,0,.75); color:#fff; }
  .bar.zoom .readout.left { transform:translateX(-100%); margin-left:-6px; }
  .bar.zoom [hidden] { display:none; }
  .single .day[data-day] { cursor:pointer; }
  .history .target { stroke:#ffe14d; stroke-width:1; }
  /* The current time: one line across the thermostats of the day, each bar's line reaching the
     next bar (up to 9 px away: 24 px bars in 28 px rows, 5 px apart), with a triangle at each
     end, like a playhead */
  .now { position:absolute; top:-3px; bottom:-3px; width:2px; margin-left:-1px; z-index:5; pointer-events:none;
    color:var(--primary-text-color); background:currentColor; filter:drop-shadow(0 1px 2px rgba(0,0,0,.45)); }
  .sub:not(:first-child) .now { top:-10px; }
  .sub:not(:last-child) .now { bottom:-10px; }
  .sub:first-child .now::before, .sub:last-child .now::after { content:''; position:absolute; left:50%; margin-left:-5px;
    border-left:5px solid transparent; border-right:5px solid transparent; }
  .sub:first-child .now::before { top:0; border-top:6px solid; }
  .sub:last-child .now::after { bottom:0; border-bottom:6px solid; }
  .ibtn { width:28px; height:28px; padding:0; display:inline-flex; align-items:center; justify-content:center;
    border:1px solid var(--divider-color); border-radius:6px; background:var(--card-background-color);
    color:var(--secondary-text-color); cursor:pointer; }
  .ibtn svg { width:16px; height:16px; fill:currentColor; }
  .ibtn:hover:not(:disabled) { color:var(--primary-color); border-color:var(--primary-color); }
  .ibtn.open { color:var(--primary-color); border-color:var(--primary-color); }
  .ibtn:disabled { opacity:.35; cursor:default; }
  /* A day with nothing to offer keeps its place in the grid */
  .ibtn.none { visibility:hidden; }
  .bar.clipsrc { outline:2px dashed var(--primary-color); outline-offset:2px; }
  .menu { position:absolute; z-index:12; min-width:230px; padding:6px 0; border-radius:10px;
    background:var(--card-background-color); border:1px solid var(--divider-color);
    box-shadow:0 6px 20px rgba(0,0,0,.25); }
  .mh { padding:4px 14px 6px; font-size:.78em; color:var(--secondary-text-color); }
  .mi { display:flex; align-items:center; gap:10px; width:100%; padding:8px 14px; border:0; background:transparent;
    text-align:left; cursor:pointer; font-size:.92em; }
  .mi:hover:not(:disabled) { background:var(--secondary-background-color); }
  .mi:disabled { opacity:.4; cursor:default; }
  .mi svg { width:16px; height:16px; fill:currentColor; flex:none; }
  .mi:not(:has(svg)) span { padding-left:26px; }
  .mi small { display:block; font-size:.8em; color:var(--secondary-text-color); }
  .sep { height:1px; margin:5px 0; background:var(--divider-color); }
  .hint { margin-top:10px; font-size:.8em; color:var(--secondary-text-color); }
  .editor { position:absolute; z-index:11; visibility:hidden; box-sizing:border-box; width:max-content; max-width:min(500px, calc(100% - 16px));
    padding:10px 12px; border-radius:10px; background:var(--card-background-color);
    border:1px solid var(--divider-color); box-shadow:0 6px 20px rgba(0,0,0,.25);
    display:flex; flex-direction:column; gap:var(--chauffage-row-gap); }
  /* No room above nor below its row: only the body scrolls. Its head and its buttons stay in
     sight, and the popover does not clip its caret. Its padding leaves room for the ring of a
     chip at its edges. A shadow shows on the side where there is more: the covers scroll with
     the content (local), the shadows stay with the view (scroll) */
  .ed-body { display:flex; flex-direction:column; gap:var(--chauffage-row-gap); min-height:0; overflow-y:auto;
    overscroll-behavior:contain; padding:4px; margin:-4px;
    background:linear-gradient(var(--card-background-color) 30%, transparent) top / 100% 24px no-repeat local,
      linear-gradient(transparent, var(--card-background-color) 70%) bottom / 100% 24px no-repeat local,
      radial-gradient(farthest-side at 50% 0, rgba(0,0,0,.3), transparent) top / 100% 10px no-repeat scroll,
      radial-gradient(farthest-side at 50% 100%, rgba(0,0,0,.3), transparent) bottom / 100% 10px no-repeat scroll; }
  .editor > .ed-head, .editor > .ed-actions { flex:none; }
  .editor.placed { visibility:visible; }
  .editor::before { content:''; position:absolute; top:-7px; left:var(--caret,50%); width:12px; height:12px;
    margin-left:-6px; transform:rotate(45deg); background:var(--card-background-color);
    border-left:1px solid var(--divider-color); border-top:1px solid var(--divider-color); }
  .editor.above::before { top:auto; bottom:-7px; border:0;
    border-right:1px solid var(--divider-color); border-bottom:1px solid var(--divider-color); }
  /* Override (temporary setpoint) drawn over the schedule */
  .override { position:absolute; top:3px; bottom:3px; z-index:3; box-sizing:border-box; overflow:visible;
    border-radius:4px; cursor:pointer; color:#fff; font-size:10.5px; font-weight:600; white-space:nowrap;
    display:flex; align-items:center; padding:0 6px; border:2px solid #fff;
    background:repeating-linear-gradient(135deg, #7b1fa2 0 6px, #9c4dcc 6px 12px);
    box-shadow:0 1px 4px rgba(0,0,0,.35); text-shadow:0 1px 1px rgba(0,0,0,.4); }
  .override { container-type:inline-size; }
  .override .override-label { display:inline-flex; align-items:center; gap:3px; overflow:hidden; }
  .override .override-label .rest { display:inline-flex; align-items:center; gap:3px; }
  /* The label of an override next to its block, where the block is narrower than the label */
  .override-tag { position:absolute; top:50%; left:calc(100% + 12px); transform:translateY(-50%); display:none; align-items:center;
    gap:3px; padding:1px 5px; border-radius:4px; border:1px solid #fff; background:#7b1fa2; line-height:1.3; }
  .override-tag.before { left:auto; right:calc(100% + 4px); }
  /* No room on either side without covering a slot's name: a flag above the bar */
  .override-tag.above { top:auto; bottom:calc(100% - 1px); left:-2px; transform:none; }
  .override-tag.above.end { left:auto; right:-2px; }
  .override-tag ha-icon, .override-label ha-icon { --mdc-icon-size:12px; width:12px; height:12px; display:flex; flex:none; }
  /* The width of "⏱ ⏻ → 17:00" in a block, and of "⏱ ⏻ → sam. 08:00"; then on a 12 h clock */
  @container (max-width:70px) { .override.last .override-label { display:none; } .override.last .override-tag { display:inline-flex; }
    .override:not(.last) .override-label .rest { display:none; } }
  @container (max-width:92px) { .override.last.dated .override-label { display:none; } .override.last.dated .override-tag { display:inline-flex; }
    .override.dated:not(.last) .override-label .rest { display:none; } }
  @container (max-width:90px) { .h12 .override.last .override-label { display:none; } .h12 .override.last .override-tag { display:inline-flex; }
    .h12 .override:not(.last) .override-label .rest { display:none; } }
  @container (max-width:112px) { .h12 .override.last.dated .override-label { display:none; } .h12 .override.last.dated .override-tag { display:inline-flex; }
    .h12 .override.dated:not(.last) .override-label .rest { display:none; } }
  .override.sel { outline:2px solid var(--primary-text-color); outline-offset:1px; }
  .override-handle { position:absolute; top:-6px; bottom:-6px; right:-10px; width:18px; cursor:ew-resize; touch-action:none; }
  .override-handle::after { content:''; position:absolute; left:6px; top:3px; bottom:3px; width:6px; border-radius:3px;
    background:#fff; box-shadow:0 0 0 1px rgba(0,0,0,.45); }
  .override-handle:hover .tip, .override-handle.drag .tip { display:block; }
  .override-value { padding:2px 8px; border-radius:6px; color:#fff; font-weight:600;
    background:repeating-linear-gradient(135deg, #7b1fa2 0 6px, #9c4dcc 6px 12px); }
  .muted { font-size:.85em; color:var(--secondary-text-color); }
  .ed-actions.start { margin-left:0; flex-wrap:wrap; }
  .btn.danger { color:var(--error-color,#db4437); border-color:var(--error-color,#db4437); }
  .ed-head { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; }
  .ed-head .close { margin-left:auto; }
  /* Close stays at the top right of a popover, whatever wraps in its header. A slot's times
     stay together: on a phone, the slot's name on the first line, its times on the second one */
  .editor > .ed-head:first-child { padding-right:42px; min-height:34px; }
  .editor > .ed-head:first-child > .close { position:absolute; top:10px; right:12px; margin:0; }
  .ed-times { height:var(--chauffage-chip-h); display:inline-flex; align-items:center; gap:12px; flex:none; white-space:nowrap; }
  .ed-times label { height:var(--chauffage-chip-h); display:inline-flex; align-items:center; gap:4px; line-height:1; }
  .temp-label { flex:none; }
  .ed-measured { font-size:12px; color:var(--secondary-text-color); }
  .editor input[type=text], .sched-menu input[type=text] { ${FIELD_BOX} }
  /* The buttons of a popover: as high as a chip, at its text size */
  .editor .btn { box-sizing:border-box; height:var(--chauffage-chip-h); min-height:0; padding:0 10px; font-size:13px; line-height:1;
    display:inline-flex; align-items:center; justify-content:center; gap:6px; }
  .editor .btn.icon { min-width:var(--chauffage-chip-h); }
  ${TIME_FIELD_STYLE}
  ${COLS3_STYLE('.narrow ')}
  .fixed { font-variant-numeric:tabular-nums; padding:0 4px; }
  .ed-actions { display:flex; gap:6px; margin-left:auto; }
  .btn { border:1px solid var(--divider-color); background:var(--card-background-color); padding:6px 12px;
    border-radius:8px; cursor:pointer; }
  .btn.icon { padding:6px 10px; }
  .btn.primary { background:var(--primary-color); color:var(--text-primary-color,#fff); border-color:transparent; }
  .btn:disabled { opacity:.4; cursor:default; }
  .foot { display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; margin-top:14px; }
  .legend { display:flex; flex-wrap:wrap; gap:4px 12px; font-size:.85em; color:var(--secondary-text-color); }
  /* Each entry lays out its swatch, its icon and its text on one line; one swatch size */
  .legend > span { display:inline-flex; align-items:center; gap:4px; }
  .legend i { display:inline-block; width:14px; height:14px; border-radius:3px; flex:none; box-sizing:border-box; }
  .actions { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
  .copyweek { max-width:260px; text-align:left; }
  .copyweek-menu { overflow-y:auto; }
  .msg { min-height:1.2em; margin-top:6px; font-size:.85em; color:var(--secondary-text-color); text-align:right; }
  ha-card.flat .msg:empty { min-height:0; margin:0; }
  .dirty { color:var(--warning-color,#ff9800); }
  /* Unsaved edits of the weeks: a bar at the foot of the card, kept at the bottom of the window
     while the card scrolls */
  .savebar { position:sticky; bottom:0; z-index:10; display:flex; flex-wrap:wrap; align-items:center; justify-content:flex-end;
    gap:8px; margin:10px -16px -16px; padding:10px 16px; border-top:1px solid var(--divider-color);
    background:var(--ha-card-background, var(--card-background-color)); box-shadow:0 -4px 12px rgba(0,0,0,.15);
    border-radius:0 0 var(--ha-card-border-radius,12px) var(--ha-card-border-radius,12px); }
  .savebar .dirty { margin-right:auto; font-size:.9em; }
  .loading { color:var(--secondary-text-color); }
  .legend .settings-link { white-space:nowrap; }
  .chips.with-open { position:relative; padding-right:44px; }
  .panel-open { position:absolute; top:0; right:0; display:flex; align-items:center; justify-content:center;
    width:36px; height:36px; border:0; border-radius:50%; background:transparent; color:var(--secondary-text-color);
    cursor:pointer; --mdc-icon-size:22px; }
  .panel-open:hover, .panel-open:focus-visible { background:var(--secondary-background-color); color:var(--primary-color); }
  /* Many presets stay on one line: the table scrolls sideways, the names of the thermostats stay */
  .table-wrap { overflow-x:auto; }
  /* A table wider than the screen says so: a fade and a chevron on the side with more to see, a
     shadow along the names once it is scrolled (_tableCue) */
  .table-outer { position:relative; }
  .table-outer::after { content:'›'; position:absolute; top:0; right:0; bottom:0; width:30px; z-index:2; pointer-events:none;
    display:flex; align-items:center; justify-content:flex-end; font-size:24px; line-height:1; color:var(--primary-text-color);
    background:linear-gradient(to right, transparent, var(--ha-card-background, var(--card-background-color)) 75%);
    opacity:0; transition:opacity .15s; }
  .table-outer.more-right::after { opacity:1; }
  .table-outer.more-left .pv-table th.name, .table-outer.more-left .pv-table thead th:first-child { box-shadow:6px 0 6px -4px rgba(0,0,0,.3); }
  .pv-list { display:grid; grid-template-columns:repeat(auto-fill, minmax(140px, 1fr)); gap:8px; }
  .pv-list .cell { align-items:flex-start; min-width:0; box-sizing:border-box; padding:8px 10px; gap:2px;
    border-color:var(--divider-color); text-align:left; }
  .pv-list .pv-val { font-size:1.2em; }
  .pv-intro { margin:0 0 10px; }
  .pv-table { border-collapse:separate; border-spacing:0; width:100%; font-size:.9em; }
  .pv-table th, .pv-table td { padding:2px; text-align:center; white-space:nowrap; }
  .pv-table thead th { border-bottom:1px solid var(--divider-color); padding-bottom:6px; }
  /* The names stay in place while the table scrolls sideways (narrow screens) */
  .pv-table th.name { position:sticky; left:0; z-index:1; text-align:left; font-weight:500; padding-right:10px;
    font-size:1em; color:var(--primary-text-color); overflow:visible;
    background:var(--ha-card-background, var(--card-background-color)); }
  .pv-table thead th:first-child { position:sticky; left:0; z-index:1; background:var(--ha-card-background, var(--card-background-color)); }
  .cell { display:inline-flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; width:100%; min-width:76px;
    padding:5px 6px; border:1px solid transparent; border-radius:6px; background:transparent; font:inherit; color:inherit; }
  button.cell { cursor:pointer; }
  button.cell:hover, .cell.on { border-color:var(--divider-color); background:var(--secondary-background-color); }
  .cell.on { border-color:var(--primary-color); }
  .pv-pname { display:inline-flex; align-items:center; gap:5px; font-weight:600; }
  .pv-pname i { display:inline-block; width:10px; height:10px; border-radius:3px; }
  .pv-default, .pv-how { font-size:.8em; color:var(--secondary-text-color); font-weight:normal; }
  .pv-val { font-weight:600; font-variant-numeric:tabular-nums; }
  .cell.default .pv-val { font-weight:normal; color:var(--secondary-text-color); }
  .pv-note { margin-top:6px; }
  .pv-add { margin-top:10px; }
  .pv-device { font-size:.9em; }
  .pv-foot .pv-del { margin-right:auto; }
  .rules-view { display:flex; flex-direction:column; gap:10px; margin-top:8px; }
  .rules-try { color:var(--primary-color); white-space:nowrap; }
  .rule { padding:8px 10px; border-radius:10px; border:1px solid var(--divider-color); display:flex; flex-direction:column; gap:6px; }
  .rule-head { display:flex; align-items:center; gap:8px; }
  .rule-num { font-weight:500; }
  .rule-state { font-size:.78em; padding:1px 8px; border-radius:10px; background:var(--secondary-background-color); color:var(--secondary-text-color); }
  .rule-state.true { background:var(--success-color,#43a047); color:#fff; }
  .rule-state.error { background:var(--error-color,#db4437); color:#fff; }
  .rule-tools { margin-left:auto; display:flex; gap:4px; }
  .rule textarea { width:100%; box-sizing:border-box; font-family:var(--code-font-family,monospace); font-size:.85em;
    padding:6px; border-radius:6px; border:1px solid var(--divider-color); background:var(--card-background-color);
    color:var(--primary-text-color); resize:vertical; }
  .rule-then { display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:.9em; }
  .rule-then select { padding:4px 6px; border-radius:6px; border:1px solid var(--divider-color); max-width:100%;
    background:var(--card-background-color); color:var(--primary-text-color); }
  .rule-result { font-size:.8em; color:var(--secondary-text-color); overflow-wrap:anywhere; }
  .rule-result.error { color:var(--error-color,#db4437); }
  .rules-outcome { font-size:.9em; }
  /* Popover of a preset cell: a grid of lines (label, then its field on the right), OK at the foot */
  .cell-ed { gap:12px; width:min(380px, calc(100% - 16px)); }
  .cell-ed .ed-head strong { display:flex; align-items:center; gap:8px; }
  /* A list is a field like the others: a grey one reads as disabled */
  .cell-ed select { ${FIELD_BOX} max-width:100%; }
  .cell-ed input[type=color] { box-sizing:border-box; width:40px; height:var(--chauffage-chip-h); padding:0 2px; flex:none; }
  .cell-ed input[type=radio], .cell-ed input[type=checkbox] { padding:0; margin:0; }
  .pv-dot { width:12px; height:12px; border-radius:3px; flex:none; }
  /* A choice's label stays on one line; its field takes the rest (a list too long ends in "…") */
  .pv-choices { display:flex; flex-direction:column; gap:10px; }
  /* One row per answer (#91): the default, its own preset, a temperature. Its radio and its
     label on one line, its field after them; at a phone's width the field goes to the next
     line, on the right */
  .pv-row { display:flex; flex-wrap:wrap; align-items:center; gap:6px 8px; min-height:30px; cursor:pointer; }
  .pv-row > span:not(.pv-field) { min-width:0; overflow-wrap:anywhere; }
  .pv-row > input[type=radio] { width:18px; height:18px; margin:0; cursor:pointer; flex:none; }
  .pv-row .pv-field { flex:1 1 auto; justify-content:flex-end; }
  /* On an air conditioner that heats and cools: "When heating" over the rows, "When cooling"
     over its field */
  .pv-when { display:flex; align-items:center; gap:6px; font-weight:600; font-size:.9em; }
  .pv-when ha-icon { --mdc-icon-size:16px; width:16px; height:16px; }
  .pv-cool { cursor:default; }
  .pv-field { margin-left:auto; min-width:0; display:flex; justify-content:flex-end; }
  .pv-fields { display:grid; grid-template-columns:auto 1fr; align-items:center; gap:10px 12px; }
  .pv-fields > .pv-temp { justify-self:end; }
  .pv-name { display:flex; align-items:center; gap:6px; }
  .pv-name input[type=text] { flex:1; min-width:0; }
  .pv-delete { display:flex; flex-direction:column; gap:8px; }
  .pv-replace { display:flex; align-items:center; gap:8px; color:var(--secondary-text-color); }
  .pv-foot { margin-left:0; justify-content:flex-end; padding-top:10px; border-top:1px solid var(--divider-color); }
  .missing { color:var(--secondary-text-color); padding:16px; }
  .missing .btn { margin-top:12px; }
  /* Several thermostats: the day's name above its rows, so that the bars get the width; beside
     them only on a wide card */
  @container (max-width:699px) {
    .multi .scale { grid-template-columns:fit-content(100px) 1fr 28px; }
    .multi .scale > div:first-child { display:none; }
    .multi .dgroup { grid-template-columns:1fr; gap:4px; }
    .multi .day { text-align:left; font-weight:500; }
  }
  @container (max-width:499px) {
    .multi .scale { grid-template-columns:fit-content(60px) 1fr 28px; }
    .dgroup { grid-template-columns:min(var(--day-w), 56px) 1fr; }
    .multi .sub { grid-template-columns:fit-content(60px) 1fr 28px; }
    .subs.layered .sub { grid-template-columns:18px fit-content(60px) 1fr 28px; }
    .layer-row, .layer-form, .layer-add { margin-left:18px; padding-left:8px; }
    .layer-row { gap:6px; }
    .sub { grid-template-columns:1fr 28px; }
    .scale { grid-template-columns:min(var(--day-w), 56px) 1fr 28px; }
    .ticks .minor { display:none; }
  }
  /* On a touch screen, the hint speaks of a finger */
  .hint .touch { display:none; }
  @media (hover:none), (pointer:coarse) {
    .hint .mouse { display:none; }
    .hint .touch { display:inline; }
  }
  @media (hover:none) {
    /* A finger: the chip's ↗ gets a larger target, so a tap beside it does not pick the chip */
    .chip-open { width:32px; height:32px; margin:-8px -10px -8px 0; }
  }
`;


// =====================================================================
//  Block added to the more-info dialog of a scheduled thermostat: current day,
//  week of the active schedule, editable temporary override.
//  HA offers no official extension point: the block is inserted into its internal
//  structure. If an HA update changes it, the block no longer shows up, with no
//  other consequence.
// =====================================================================

// Options of the block (updated by the last configured card)
const MORE_INFO_CFG = {
  language: undefined, // card option: forces the UI language
  step: 15,
  group_days: undefined, // card option: false shows every day on its own row
};

class ChauffageMoreInfo extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    linksByKeyboard(this.shadowRoot);
    this._pending = undefined; // override sent, waiting for the integration's update
    this._drag = null;
    const root = this.shadowRoot;
    root.addEventListener('click', (e) => this._onClick(e));
    root.addEventListener('change', (e) => this._onChange(e));
    root.addEventListener('pointerdown', (e) => this._onDown(e));
    root.addEventListener('pointermove', (e) => this._onMove(e));
    root.addEventListener('pointerup', () => this._onUp());
    root.addEventListener('pointercancel', () => this._onUp());
    // The end field of an override left: the end typed is applied
    listenTimeFields(this, (el) => timeFieldDone(this, el, (minutes) => this._setEnd(endOfField(el, minutes))));
  }

  set entity(id) {
    if (id !== this._entity) { this._entity = id; this._key = null; this._pending = undefined; }
  }

  get entity() { return this._entity; }

  set hass(hass) {
    this._hass = hass;
    const c = MORE_INFO_CFG;
    const s = hass.states;
    this._loc = makeLocale(hass, c.language);
    const src = dataSource(hass);
    if (src.available && !this._unlisten) {
      this._unlisten = INTEGRATION.listen(() => { if (this._hass) this.hass = this._hass; });
    }
    const { weeks, overrides, schedule, thermostats } = src.stamps;
    if (this._key && overrides !== this._key[2]) this._pending = undefined;
    if (this._key && thermostats !== this._key[4]) this._error = null; // paused or resumed: a resume error is over
    // Redraw only when relevant data changed (or every new minute)
    // (the access level gives the links; the registry gives the device)
    const key = [s[this._entity], weeks, overrides, schedule, thermostats, Math.floor(Date.now() / 60000), this._loc.signature,
      src.stamps.access, hass.entities && hass.entities[this._entity]];
    if (this._key && key.every((v, i) => v === this._key[i])) return;
    if (this._drag) return; // no redraw while dragging
    if (focusedField(this.shadowRoot, 'input.time')) { this._redrawLater = true; return; } // nor while the end is typed
    this._key = key;
    this._render();
  }

  _preset(id) {
    return presetOf(presetsOf(dataSource(this._hass), this._loc), id, this._loc);
  }

  _currentOverride() {
    if (this._pending !== undefined) return this._pending;
    return filterActive(dataSource(this._hass).overrides())[this._entity] || null;
  }

  disconnectedCallback() {
    if (this._unlisten) this._unlisten();
    this._unlisten = null;
  }

  _send(override) {
    override = withoutAir(override);
    // Set from this block: the block stays unfolded on a thermostat card, for the next tap
    if (override && this._creating) this._changeOpen = true;
    this._pending = override;
    this._render();
    dataSource(this._hass).setOverride(this._entity, override)
      .catch(() => { this._pending = undefined; this._render(); });
  }

  // New end: at least one step after now
  _setEnd(endsAt) {
    const d = this._currentOverride();
    if (!d) return;
    const min = new Date(Date.now() + MORE_INFO_CFG.step * 60000);
    const { ends_at: _reason, ...chosen } = d; // an end the user chooses: no longer the next slot
    this._send({ ...chosen, end: (endsAt < min ? min : endsAt).toISOString() });
  }

  // The active schedule's name, opening its page in the panel with Set up (canSetUp), and the
  // thermostat's week in it, without its layers
  _week() {
    const src = dataSource(this._hass);
    const schedule = src.activeSchedule();
    const name = schedule ? src.scheduleName(schedule) : '';
    const link = schedule && src.editable
      ? `<span class="mi-link" role="link" tabindex="0" data-navigate="${panelPath(`schedules/${esc(schedule)}`)}">${esc(name)}</span>` : esc(name);
    return { schedule: link, week: scheduleWeek(src, this._entity) };
  }

  // The layers that apply now over a day (today, or the day an override ends)
  _stack(day) {
    const src = dataSource(this._hass);
    return applyingStack(src, src.activeSchedule(), (layer) => layerBlocks(src.layerDay(this._entity, layer.id, day)));
  }

  // A layer's own row of the week: its blocks, nothing elsewhere
  _layerBar(layer, blocks) {
    const segHtml = blocks.map(({ start, end, preset }) => {
      const p = this._preset(preset);
      return `<div class="seg" style="left:${pct(start)}%;width:${pct(end - start)}%;background:${p.color}" title="${esc(`${layer.name} · ${this._loc.time(start)} → ${this._loc.time(end)} · ${p.name}`)}"></div>`;
    }).join('');
    return `<div class="bar">${segHtml}</div>`;
  }

  _bar(stored, piece, showNow, big, stack = []) {
    const segs = dayOn(this._hass, this._entity, stored); // an air conditioner's slots heat or cool
    const segHtml = segs.map((s, i) => {
      const end = i < segs.length - 1 ? segs[i + 1].start : DAY_MIN;
      // An off slot is grey, a fan-only slot has Home Assistant's color of fan only, a cooling
      // slot its preset's cool color; each with the icon of its HVAC mode (#91)
      const off = isOff(s);
      const fan = isFan(s);
      const time = big && end - s.start >= (this._loc.hour12 ? 120 : 90) ? this._loc.time(s.start) : '';
      const txt = big ? `<span>${time}${hvacIcon(slotMode(s))}</span>` : '';
      const what = slotName(s, presetsOf(dataSource(this._hass), this._loc), this._loc);
      const background = off ? `background:${OFF_COLOR}` : fan ? '' : hasNoPreset(s) ? hvacSlotStyle(slotMode(s)) : `background:${slotColor(this._preset(s.preset), s)}`;
      return `<div class="seg${off ? ' off' : ''}${fan ? ' fan' : ''}" style="left:${pct(s.start)}%;width:${pct(end - s.start)}%;${background}" title="${this._loc.time(s.start)} → ${this._loc.time(end)} · ${esc(what)}">${txt}</div>`;
    }).join('');
    let override = '';
    if (piece) {
      // End handle only on the large bar of the day the override ends
      const handle = big && piece.isLast
        ? `<div class="override-handle" data-day="${piece.day}" title="${esc(this._loc.t('dragToChangeEnd'))}"><span class="tip">${this._loc.time(piece.end)}</span></div>`
        : '';
      override = `<div class="override" style="left:${pct(piece.start)}%;width:${pct(piece.end - piece.start)}%">${handle}</div>`;
    }
    const now = showNow ? `<div class="now" style="left:${pct(nowMin())}%"></div>` : '';
    const layers = stackHtml(stack, (id) => this._preset(id), this._loc);
    return `<div class="bar${big ? ' big' : ''}"${stackStyle(stack)}>${segHtml}${layers}${override}${now}</div>`;
  }

  _render() {
    const t = this._loc.t;
    const { schedule, week } = this._week();
    if (!week) { this.shadowRoot.innerHTML = ''; this.style.display = 'none'; return; }
    // A temperature being typed survives the redraw (a new state of the thermostat, every minute)
    const focused = focusedField(this.shadowRoot, OVERRIDE_TEMPERATURE);
    const typed = focused ? focused.value : null;
    this.style.display = '';
    const today = todayIdx();
    const d = this._currentOverride();
    const pieces = overridePieces(d);
    this._pieces = pieces;

    const segs = week[today];
    // Next to Home Assistant's own dialog: the HVAC modes in full, as it names them
    const names = fullNames(this._loc, this._hass, this._entity);
    const followText = planText(dataSource(this._hass).planned(this._entity), (id) => this._preset(id).name, names,
      hasModeRow(this._hass, this._entity));
    const layerNow = layerAt(dataSource(this._hass), this._entity, new Date());

    let status;
    let endDay = '';
    const src = dataSource(this._hass);
    // What changes an override, or sets one: the same controls as in the card's popover
    const body = (override) => overrideBodyHtml(override, src, this._entity, this._hass, this._loc,
      { step: MORE_INFO_CFG.step, line: 'line', actions: 'btns', endLoc: names });
    if (d) {
      this._creating = false;
      const lastPiece = pieces.find((p) => p.isLast);
      const change = body(d);
      const resume = `<button class="danger" data-act="override-del">${esc(t('resume'))}</button>`;
      // What the override is, until when, and what comes next: "Cool · Comfort 25° until 23:00,
      // then Heat · Eco". On a thermostat card, the rest is folded under "Change". In the
      // more-info dialog, everything shows
      status = `<div class="status derogation">
        <div class="line">${this.hasAttribute('embedded')
    // A thermostat card names the override in its header: here, until when. The more-info
    // dialog says the end in the block of its end
    ? `<span class="override-until">⏱ ${esc(overrideUntilText(d, src, this._entity, names, this._hass))}</span>`
    : `<span class="override-value">⏱ ${esc(overrideSummary(d, src, this._entity, this._loc, this._hass))}</span>`}
        </div>
        ${this.hasAttribute('embedded')
    ? `<div class="btns">${resume}</div><details class="change"${this._changeOpen ? ' open' : ''}><summary>${esc(t('change'))}</summary><div class="change-body">${change}</div></details>`
    : `${change}<div class="btns">${resume}</div>`}
      </div>`;
      // Ends on another day: also show that day's large bar (with the handle)
      if (lastPiece && lastPiece.day !== today) {
        endDay = `<div class="today-lbl">${this._loc.days[lastPiece.day]}</div>
          ${this._bar(week[lastPiece.day], lastPiece, false, true, this._stack(lastPiece.day))}`;
      }
    } else if (dataSource(this._hass).paused(this._entity)) {
      this._creating = false;
      // Resume is at the foot, in place of Pause
      status = `<div class="status"><div class="line"><span class="muted">${esc(t('pausedInfo'))}</span></div></div>`;
    } else {
      if (!this._creating) this._changeOpen = false; // the next override starts folded
      // "Temporary setpoint…" unfolds the same controls, to set one
      status = `<div class="status${this._creating ? ' derogation' : ''}">
        <div class="line"><span><span class="muted">${esc(t('followsSchedule'))}</span> ${esc(followText)}${layerNow ? ` <span class="muted">· ${esc(layerNow.name)}</span>` : ''}</span>
          <button data-new-override>${esc(t('newOverride'))}</button></div>
        ${this._creating ? body(null) : ''}
      </div>`;
    }

    // Identical days on one row (card option `group_days`), like the schedule card
    const order = this._loc.dayOrder;
    // The week is the plan: the schedule, then each enabled layer that has something that day,
    // whatever applies now
    const enabled = src.layers(src.activeSchedule()).filter((l) => l.enabled);
    const blocksOf = (layer, d) => layerBlocks(src.layerDay(this._entity, layer.id, d));
    const dayKey = (d) => `${serializeDay(dayOn(this._hass, this._entity, week[d])).join(',')}${JSON.stringify(enabled.map((l) => blocksOf(l, d)))}`;
    const rows = (MORE_INFO_CFG.group_days === false ? order.map((d) => [d]) : rowsOfDays(order, dayKey))
      .map((days) => `<div class="row${days.includes(today) ? ' today' : ''}">
        <span>${esc(this._loc.daysLabel(days))}</span>${this._bar(week[days[0]], rowPiece(pieces, days), false, false)}</div>
        ${[...enabled].reverse().filter((l) => blocksOf(l, days[0]).length).map((l) => `<div class="row layer">
          <span title="${esc(layerTitle(l))}">${esc(l.name)}</span>${this._layerBar(l, blocksOf(l, days[0]))}</div>`).join('')}`).join('');
    const ticks = [0, 6, 12, 18, 24].map((h) => `<span>${this._loc.tick(h)}</span>`).join('');
    const weekLink = this._weekLink();

    this.shadowRoot.innerHTML = `<style>${MORE_INFO_STYLE}</style>
      <div class="wrap">
        <div class="title">${esc(t('schedule'))} <span class="muted">· ${schedule}</span></div>
        ${status}
        ${this._error ? `<div class="msg">${esc(this._error)}</div>` : ''}
        <div class="today-lbl">${esc(t('todayTitle'))}</div>
        ${this._bar(segs, rowPiece(pieces, [today]), true, true, this._stack(today))}
        ${endDay}
        <div class="ticks">${ticks}</div>
        <details class="week-fold"><summary>${esc(t('week'))}</summary>${weekLink
          ? `<div class="week" role="link" tabindex="0" title="${esc(t('editWeek'))}" ${weekLink}>${rows}</div>`
          : `<div class="week">${rows}</div>`}</details>
        ${this._footHtml()}
      </div>`;
    // Keeps the "week" section open / closed across redraws
    const det = this.shadowRoot.querySelector('details.week-fold');
    det.open = !!this._weekOpen;
    det.addEventListener('toggle', () => { this._weekOpen = det.open; });
    // And "Change", on a thermostat card
    const change = this.shadowRoot.querySelector('details.change');
    if (change) change.addEventListener('toggle', () => { this._changeOpen = change.open; });
    if (typed !== null) restoreTyped(this.shadowRoot, OVERRIDE_TEMPERATURE, typed);
  }

  // Where "Edit its week" leads (#99). With Set up (canSetUp): the thermostat's page in the panel,
  // scrolled to its week in the active schedule. With Plan (canPlan): the first dashboard view
  // with a schedule card of this thermostat, the thermostat cards can't edit a week. Else nowhere.
  _weekPath() {
    const src = dataSource(this._hass);
    if (src.editable) return weeksPath(this._entity, src.activeSchedule());
    if (!src.plannable) return null;
    if (this._placements === undefined) {
      this._placements = null;
      placements(this._hass).then((p) => {
        this._placements = p;
        if (this._hass && this.isConnected) this._render();
      });
    }
    const place = ((this._placements || {})[this._entity] || []).find((p) => p.programme);
    return place ? place.path : null;
  }

  _weekLink() {
    const path = this._weekPath();
    return path ? `data-navigate="${esc(path)}"` : '';
  }

  // The foot: Edit its week (canPlan), and Pause, or Control in its place (anyone who may control
  // the thermostat). Its entities and its devices are on the device's page and on the panel's page
  _footHtml() {
    const t = this._loc.t;
    const src = dataSource(this._hass);
    const weekLink = this._weekLink();
    const links = weekLink
      ? `<span class="mi-link" role="link" tabindex="0" ${weekLink}>${esc(t('editWeek'))}</span>`
      : '';
    const paused = src.paused(this._entity);
    // Pause and Control: anyone who may control the thermostat, as with its Control switch
    const button = paused ? `<button data-resume>${esc(t('resumeShort'))}</button>` : `<button data-pause>${esc(t('pauseShort'))}</button>`;
    return `<div class="foot"><span class="links">${links}</span>${button}</div>`;
  }

  _onClick(e) {
    const link = e.target.closest('[data-more-info]');
    if (link) {
      e.stopPropagation();
      openMoreInfo(this, link.dataset.moreInfo);
      return;
    }
    // The settings, on top of the more-info dialog, which stays open under them
    if (e.target.closest('[data-open-settings]')) {
      openSettings(this, this._hass);
      return;
    }
    const to = e.target.closest('[data-navigate]');
    if (to) {
      // In the more-info dialog: closed first, the page under it otherwise. A link to the view
      // already shown only closes the dialog
      const path = to.dataset.navigate;
      leaveMoreInfo(this, () => { if (path !== window.location.pathname) navigate(path); });
      return;
    }
    const b = e.target.closest('button:not(.time-step)'); // the small arrows: listenTimeFields()
    if (!b || !this._hass) return;
    if (b.hasAttribute('data-new-override')) { this._creating = !this._creating; return this._render(); }
    this._error = null;
    if (b.hasAttribute('data-resume') || b.hasAttribute('data-pause')) {
      return dataSource(this._hass).setPaused(this._entity, b.hasAttribute('data-pause')).catch((err) => {
        this._error = errorText(this._loc.t, err);
        this._render();
      });
    }
    const d = this._currentOverride();
    const act = b.dataset.act;
    if (act === 'override-step') return stepOverrideTemperature(b, this._hass, this._entity, this._loc);
    if (act === 'override-add') return d && this._setEnd(endMovedBy(d.end, Number(b.dataset.min)));
    const changed = nextOverride(act, b.dataset, d, dataSource(this._hass), this._entity, this._hass);
    return changed && this._send(changed === RESUME ? null : changed);
  }

  _onChange(e) {
    const el = e.target;
    if (el.hasAttribute('data-override-temperature') && Number.isFinite(parseDecimal(el.value))) {
      this._send(overrideWithTemperature(this._currentOverride(), dataSource(this._hass), this._entity, parseDecimal(el.value), this._hass));
    }
  }

  // ----- dragging the override's end -----

  _onDown(e) {
    const h = e.target.closest('.override-handle');
    if (!h) return;
    const piece = (this._pieces || []).find((p) => p.isLast);
    if (!piece) return;
    e.preventDefault();
    h.setPointerCapture(e.pointerId);
    h.classList.add('drag');
    this._drag = { piece, handle: h, el: h.parentElement, bar: h.closest('.bar'), end: piece.end, moved: false };
  }

  _onMove(e) {
    const dr = this._drag;
    if (!dr) return;
    const step = MORE_INFO_CFG.step;
    const p = dr.piece;
    const r = dr.bar.getBoundingClientRect();
    const raw = Math.max(0, Math.min(DAY_MIN, ((e.clientX - r.left) / r.width) * DAY_MIN));
    const isToday = p.d0.toDateString() === new Date().toDateString();
    const min = Math.max(p.start + step, isToday ? Math.ceil((nowMin() + 1) / step) * step : 0);
    const m = Math.max(min, Math.min(DAY_MIN, Math.round(raw / step) * step));
    if (m === dr.end) return;
    dr.end = m;
    dr.moved = true;
    dr.el.style.width = `${pct(m - p.start)}%`;
    dr.handle.querySelector('.tip').textContent = this._loc.time(m);
  }

  _onUp() {
    const dr = this._drag;
    if (!dr) return;
    this._drag = null;
    if (dr.moved) this._setEnd(atMinutes(dr.piece.d0, dr.end, new Date()));
    else dr.handle.classList.remove('drag');
  }
}

const MORE_INFO_STYLE = `
  .off-note { margin:6px 0; padding:6px 10px; border-radius:8px; font-size:.9em;
    background:rgba(255,152,0,.15); color:var(--primary-text-color); }
  :host { display:block; margin:16px 0 8px; }
  .wrap { padding:14px 16px 4px; border-top:1px solid var(--divider-color); }
  /* In the thermostat card: under its header */
  :host([embedded]) { margin:0; }
  :host([embedded]) .wrap { padding:0; border-top:0; }
  ${LINK_STYLE}
  .foot { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; margin-top:12px; padding-top:10px;
    border-top:1px solid var(--divider-color); }
  .foot .links { display:flex; flex-wrap:wrap; gap:4px 12px; flex:1 1 auto; font-size:.88em; color:var(--secondary-text-color); }
  .title { font-weight:600; margin-bottom:8px; }
  .muted { color:var(--secondary-text-color); font-weight:normal; font-size:.9em; }
  .status { font-size:.92em; margin-bottom:10px; }
  .msg { font-size:.85em; color:var(--error-color,#db4437); margin-bottom:10px; }
  .status.derogation { display:flex; flex-direction:column; gap:var(--chauffage-row-gap); }
  .override-value { padding:2px 8px; border-radius:6px; color:#fff; font-weight:600;
    background:repeating-linear-gradient(135deg, #7b1fa2 0 6px, #9c4dcc 6px 12px); }
  .btns { display:flex; flex-wrap:wrap; gap:6px; }
  button { box-sizing:border-box; height:var(--chauffage-chip-h); font:inherit; font-size:13px; line-height:1; padding:0 10px;
    border-radius:8px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;
    border:1px solid var(--divider-color); background:var(--card-background-color); color:var(--primary-text-color); }
  button.danger { color:var(--error-color,#db4437); border-color:var(--error-color,#db4437); }
  .today-lbl { font-size:.8em; color:var(--secondary-text-color); margin-bottom:4px; }
  .bar { position:relative; height:12px; border-radius:4px; overflow:hidden; background:var(--divider-color); flex:1; }
  .bar.big { height:30px; border-radius:6px; overflow:visible; }
  .seg { position:absolute; top:0; bottom:0; color:#fff; font-size:10.5px; font-weight:600; overflow:hidden;
    display:flex; align-items:center; padding-left:4px; box-sizing:border-box; white-space:nowrap; }
  /* A time that does not fit is hidden, never cut ("07:0") */
  .bar.big .seg { container-type:inline-size; }
  @container (max-width:38px) { .seg span { visibility:hidden; font-size:0; } }
  .seg span ha-icon { --mdc-icon-size:12px; width:12px; height:12px; vertical-align:-2px; visibility:visible; }
  .seg span:not(:empty) ha-icon { margin-left:3px; }
  .bar.big .seg:first-child { border-radius:6px 0 0 6px; }
  .bar.big .seg:nth-last-child(1 of .seg) { border-radius:0 6px 6px 0; }
  .override { position:absolute; top:2px; bottom:2px; border:2px solid #fff; border-radius:3px; box-sizing:border-box;
    background:repeating-linear-gradient(135deg, #7b1fa2 0 5px, #9c4dcc 5px 10px); }
  .bar:not(.big) .override { top:0; bottom:0; border-width:1px; }
  .bar.big .override { z-index:2; box-shadow:0 1px 4px rgba(0,0,0,.35); }
  .override-handle { position:absolute; top:-6px; bottom:-6px; right:-10px; width:18px; cursor:ew-resize; touch-action:none; }
  .override-handle::after { content:''; position:absolute; left:6px; top:3px; bottom:3px; width:6px; border-radius:3px;
    background:#fff; box-shadow:0 0 0 1px rgba(0,0,0,.45); }
  .tip { display:none; position:absolute; bottom:100%; left:50%; transform:translate(-50%,-2px); z-index:4;
    padding:2px 6px; border-radius:4px; font-size:11px; white-space:nowrap;
    background:var(--primary-text-color); color:var(--card-background-color); }
  .override-handle:hover .tip, .override-handle.drag .tip { display:block; }
  .line { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; }
  input.time, input[type=number] { ${FIELD_BOX} }
  input[type=number] { width:5em; }
  ${TIME_FIELD_STYLE}
  ${FAN_STYLE}
  .wrap { container-type:inline-size; }
  @container (max-width:419px) {${COLS3_STYLE('')}}
  .override-until { font-size:.92em; }
  /* "Change", on a thermostat card: what changes the override is folded under it */
  details.change > summary { margin-bottom:var(--chauffage-row-gap); }
  .change-body { display:flex; flex-direction:column; gap:var(--chauffage-row-gap); }
  .bar.big + .today-lbl { margin-top:8px; }
  .now { position:absolute; top:-3px; bottom:-3px; width:2px; margin-left:-1px; z-index:3; pointer-events:none;
    background:var(--primary-text-color); }
  .ticks { display:flex; justify-content:space-between; font-size:10px; color:var(--secondary-text-color); margin-top:3px; }
  details { margin-top:10px; }
  summary { cursor:pointer; font-size:.88em; color:var(--secondary-text-color); }
  /* One grid for the rows: the column of the days is as wide as the longest name of a row */
  .week { display:grid; grid-template-columns:fit-content(84px) 1fr; gap:4px 8px; align-items:center; margin-top:8px;
    font-size:.8em; color:var(--secondary-text-color); }
  .row { display:contents; }
  .row span { line-height:1.2; }
  .row.layer span { padding-left:8px; font-size:.92em; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
  ${LAYER_BLOCK_STYLE}
  .row.today span { color:var(--primary-color); font-weight:700; }
`;

// =====================================================================
//  Thermostat card (custom:chauffage-thermostat-card, #39): one scheduled thermostat, to place in
//  one's own dashboard, like HA's Tile or Thermostat cards. Its header says what the thermostat
//  does now; under it, the block of the more-info dialog (why and until when, today, a temporary
//  setpoint, the week), so that both stay the same. What it names opens in Home Assistant.
// =====================================================================

const THERMOSTAT_CARD_STYLE = `
  :host { display:block; }
  ha-card { display:block; padding:14px 16px 12px; }
  .tc-head { display:grid; grid-template-columns:1fr auto; align-items:center; gap:2px 12px; margin-bottom:12px; }
  .tc-name { font-size:1.1em; font-weight:500; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .tc-temp { grid-row:span 2; font-size:2em; font-weight:300; font-variant-numeric:tabular-nums; }
  .tc-state { justify-self:start; display:inline-flex; align-items:center; gap:5px; padding:1px 8px; border-radius:10px;
    font-size:.88em; font-weight:500; white-space:nowrap; background:var(--secondary-background-color); }
  .tc-state i { width:10px; height:10px; border-radius:3px; flex:none; }
  .tc-state .m ha-icon { --mdc-icon-size:12px; width:12px; height:12px; }
  .tc-state.override { color:#fff; background:${OVERRIDE_STRIPES}; }
  ${LINK_STYLE}
  .msg { color:var(--secondary-text-color); font-size:.92em; }
`;

class ChauffageThermostatCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    linksByKeyboard(this.shadowRoot);
    this.shadowRoot.addEventListener('click', (e) => this._onClick(e));
  }

  static getConfigElement() {
    return document.createElement('chauffage-thermostat-card-editor');
  }

  // A new card: a thermostat Chauffage schedules, otherwise the first thermostat
  static async getStubConfig(hass) {
    const scheduled = dataSource(hass).scheduled().filter((e) => hass.states[e]);
    const climates = Object.keys(hass.states).filter((e) => e.startsWith('climate.'));
    return { entity: scheduled[0] || climates[0] || '' };
  }

  setConfig(config) {
    if (!config || !config.entity) {
      const lang = (config && config.language) || (typeof navigator !== 'undefined' && navigator.language);
      throw new Error(makeLocale(null, lang).t('entityRequired'));
    }
    this._config = config;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._unlisten && dataSource(hass).available) {
      this._unlisten = INTEGRATION.listen(() => { if (this._hass) this.hass = this._hass; });
    }
    if (!this._config) return;
    const src = dataSource(hass);
    // Redrawn when the thermostat, the integration's data or the access level change; the block
    // follows by itself
    const key = [hass.states[this._config.entity], src.stamps.weeks, src.stamps.overrides, src.stamps.schedule,
      src.stamps.thermostats, JSON.stringify(src.planned(this._config.entity)), makeLocale(hass, this._config.language).signature,
      hass.user && hass.user.is_admin, src.stamps.access, src.ready, src.stale, src.outdated, this._config];
    if (!this._key || key.some((v, i) => v !== this._key[i])) {
      this._key = key;
      this._render();
    }
    const block = this.shadowRoot.querySelector('chauffage-moreinfo');
    if (block) block.hass = hass;
  }

  connectedCallback() {
    if (this._hass && !this._unlisten && dataSource(this._hass).available) this.hass = this._hass;
  }

  disconnectedCallback() {
    if (this._unlisten) this._unlisten();
    this._unlisten = null;
  }

  getCardSize() {
    return 5;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  _render() {
    const hass = this._hass;
    const loc = makeLocale(hass, this._config.language);
    const t = loc.t;
    const entity = this._config.entity;
    const src = dataSource(hass);
    const card = (body) => fillCard(this.shadowRoot, THERMOSTAT_CARD_STYLE, body);
    // Without the data yet, the thermostat card already shows the thermostat: no "…"
    const notice = sourceNotice(src);
    if (notice && !notice.loading) {
      card(`<div class="msg">${esc(t(notice.text))}</div>`);
      return;
    }
    const st = hass.states[entity];
    const name = st ? thermostatName(hass, entity, this._config.name) : entity;
    const a = (st && st.attributes) || {};
    const measured = a.current_temperature != null ? `${loc.number(a.current_temperature)}°` : '';
    const head = `<div class="tc-head">
        <div class="tc-name">${st ? entityLinkHtml(entity, name, t('openThermostat')) : esc(name)}</div>
        <div class="tc-temp">${measured}</div>
        ${st ? this._stateHtml(loc, src, st) : `<span class="msg">${esc(t('entityMissing', { entity }))}</span>`}
      </div>`;
    if (!src.ready || !st) {
      card(head);
      return;
    }
    if (!src.scheduled().includes(entity)) {
      // Scheduling it is setting up (canSetUp): from the panel's Thermostats tab
      const scheduleIt = src.editable
        ? ` <span class="mi-link" role="link" tabindex="0" data-navigate="${panelPath('thermostats')}">${esc(t('scheduleIt'))}</span>` : '';
      card(`${head}<div class="msg">${esc(t('notScheduled'))}${scheduleIt}</div>`);
      return;
    }
    // The block of the more-info dialog, with its foot: the thermostat's own entities, its device,
    // Pause or Resume. Kept when it is there: only the header is drawn again (a field being typed
    // in the block keeps its focus while the thermostat reports)
    let block = this.shadowRoot.querySelector('chauffage-moreinfo');
    const header = this.shadowRoot.querySelector('.tc-head');
    if (block && header && block.entity === entity) {
      header.outerHTML = head;
    } else {
      card(`${head}<chauffage-moreinfo embedded></chauffage-moreinfo>`);
      block = this.shadowRoot.querySelector('chauffage-moreinfo');
    }
    block.entity = entity;
    block.hass = hass;
  }

  // What it does now: its temporary setpoint, or the preset of its schedule (the thermostat's
  // own when paused), with its setpoint
  _stateHtml(loc, src, st) {
    const t = loc.t;
    const a = st.attributes;
    const setpoint = a.temperature != null ? `${loc.number(a.temperature)}°` : '';
    const text = (label) => esc([label, setpoint].filter(Boolean).join(' · '));
    const presets = presetsOf(src, loc);
    const paused = src.paused(this._config.entity);
    const d = !paused && filterActive(src.overrides())[this._config.entity];
    // An off override: "⏱ Off", no setpoint (#91)
    if (isOffOverride(d)) return `<span class="tc-state override">⏱ ${esc(modeName(loc, 'off'))}</span>`;
    // On a thermostat that lists more than one "on" HVAC mode: "⏱ Cool · Comfort 25°"
    if (d && hasModeRow(this._hass, this._config.entity)) return `<span class="tc-state override">⏱ ${esc(overrideSummary(d, src, this._config.entity, loc, this._hass))}</span>`;
    // An override at a temperature (not a preset) is that temperature: said once, not "17,5 °C · 17,5°"
    if (d && targetKind(d.target) === 'temperature' && !presets.some((p) => p.id === d.preset)) {
      return `<span class="tc-state override">⏱ ${hvacIconHtml(overrideHvac(d))}${esc(`${loc.number(d.target.temperature)}°`)}</span>`;
    }
    if (d) return `<span class="tc-state override">⏱ ${hvacIconHtml(overrideHvac(d))}${text(overrideLabel(d, loc, presets))}</span>`;
    const plan = paused ? null : src.planned(this._config.entity);
    // A thermostat that protects itself (a VTherm's window, auto start/stop) says why, and the
    // preset it restarts on, without setpoint, also while its window keeps it heating at the
    // frost setpoint; an off slot, or a thermostat off, reads "Off" without setpoint
    const requested = a.requested_state && a.requested_state.preset;
    const cause = causeText(src, this._config.entity, loc,
      requested ? presetOf(presets, String(requested), loc).name : null);
    if (cause) return `<span class="tc-state"><i style="background:${OFF_COLOR}"></i>${esc(cause.long)}</span>`;
    if (st.state === 'off' || (plan && plan.hvac_mode === 'off')) return `<span class="tc-state"><i style="background:${OFF_COLOR}"></i>${esc(modeName(loc, 'off'))}</span>`;
    // A fan-only, a dry or an auto slot: its HVAC mode, in Home Assistant's color, without setpoint
    if (plan && NO_PRESET_MODES.includes(plan.hvac_mode)) return `<span class="tc-state"><i style="background:${hvacColor(plan.hvac_mode)}"></i>${esc(modeName(loc, plan.hvac_mode))}</span>`;
    let label;
    let color = null;
    if (plan && plan.preset) {
      ({ name: label, color } = presetOf(presets, plan.preset, loc));
      // The HVAC mode of the slot, where the thermostat lists more than one: "Cool · Comfort"
      if (hasModeRow(this._hass, this._config.entity) && SETPOINT_MODES.includes(plan.hvac_mode)) {
        label = `${modeName(loc, plan.hvac_mode)} · ${label}`;
        color = presetColorIn(presetOf(presets, plan.preset, loc), plan.hvac_mode);
      }
    }
    else if (a.preset_mode && MANUAL_PRESETS.includes(String(a.preset_mode).toLowerCase())) label = t('manual');
    else label = a.preset_mode ? loc.preset(a.preset_mode) : '';
    return `<span class="tc-state">${color ? `<i style="background:${color}"></i>` : ''}${text(label)}</span>`;
  }

  _onClick(e) {
    const link = e.target.closest('[data-more-info]');
    if (link) openMoreInfo(this, link.dataset.moreInfo);
    const to = e.target.closest('[data-navigate]');
    if (to && this.shadowRoot.contains(to)) navigate(to.dataset.navigate);
  }
}

// Its visual editor: the thermostat, and its name (HA's name field from 2025.11, text before)
class ChauffageThermostatCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  setConfig(config) {
    this._config = config;
    this._render();
  }

  _render() {
    if (!this._config || !this._hass) return;
    const loc = makeLocale(this._hass);
    const haName = haAtLeast(this._hass, 2025, 11);
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const { entity, name } = e.detail.value;
        const config = { ...this._config, entity: entity || this._config.entity };
        if (name === undefined || name === '' || (Array.isArray(name) && !name.length)) delete config.name;
        else config.name = name;
        this._config = config;
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
      });
      this.shadowRoot.appendChild(this._form);
    }
    const form = this._form;
    form.hass = this._hass;
    form.schema = [
      { name: 'entity', required: true, selector: { entity: { domain: 'climate' } } },
      haName ? { name: 'name', selector: { entity_name: {} }, context: { entity: 'entity' } } : { name: 'name', selector: { text: {} } },
    ];
    form.computeLabel = (s) => loc.t(s.name === 'name' ? 'editorName' : 'editorThermostat');
    const c = this._config;
    form.data = haName ? { entity: c.entity, ...(c.name !== undefined ? { name: c.name } : {}) }
      : { entity: c.entity, name: typeof c.name === 'string' ? c.name : '' };
  }
}

// =====================================================================
//  Rooms card (custom:chauffage-rooms-card): one dense row per scheduled thermostat, for one's own
//  dashboard or a pop-up, drawn like Home Assistant's Tile card. A row says what the thermostat
//  does now and what comes next. Its controls are Home Assistant's own commands (setpoint, HVAC
//  mode), as from the thermostat: Chauffage makes them an override. The row opens the thermostat.
// =====================================================================

// How long the − and + wait for another tap before they set the setpoint, in milliseconds
const ROOMS_SEND_DELAY = 1500;
// How long a row waits for the thermostat to answer a setpoint before it shows its own again
const ROOMS_ANSWER_DELAY = 10000;
// The color of an HVAC mode, as Home Assistant's Tile card draws it
const tileColor = (mode) => (mode === 'off'
  ? 'var(--state-climate-off-color, var(--state-inactive-color))'
  : `var(--state-climate-${mode === 'heat_cool' ? 'heat-cool' : mode}-color, var(--state-active-color))`);
// What a thermostat does, as the HVAC mode whose color HA's Tile card gives it: a thermostat that
// reached its setpoint (idle) is grey, as off; one that does not say is in the color of its mode
const ACTION_MODES = { heating: 'heat', preheating: 'heat', defrosting: 'heat', cooling: 'cool', drying: 'dry', fan: 'fan_only', idle: 'off', off: 'off' };
const activityMode = (st) => ACTION_MODES[st.attributes.hvac_action] || st.state;
// An instant to come, in a row: its time alone within a day ("→ Comfort 06:30" in the evening is
// tomorrow), else its day too
const soonText = (at, loc) => (at - Date.now() < DAY_MIN * 60000 ? loc.time(minutesOf(at)) : whenText(at, loc));

// What the rooms card and the summary card draw alike, as HA's Tile card does (`p`: the class
// prefix of the card): the icon, a 36px pill in its color (--tile-color), its background at 20 %;
// the name; the state; the popover menu under a button, its item checked in its color
const tileCss = (p) => `
  .${p}-badge { position:relative; flex:none; width:36px; height:36px; padding:0; border:0; overflow:hidden; background:none;
    border-radius:var(--ha-tile-icon-border-radius, 18px); display:flex; align-items:center; justify-content:center;
    color:var(--tile-color, var(--state-inactive-color)); font:inherit; --mdc-icon-size:24px; }
  .${p}-badge::before { content:''; position:absolute; inset:0; background:var(--tile-color, var(--state-inactive-color)); opacity:.2;
    transition:opacity .18s ease-in-out; }
  .${p}-badge > * { position:relative; }
  .${p}-name { display:block; font-size:var(--ha-font-size-m, 14px); font-weight:var(--ha-font-weight-medium, 500); line-height:20px;
    letter-spacing:.1px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .${p}-state { font-size:var(--ha-font-size-s, 12px); line-height:16px; letter-spacing:.4px; color:var(--primary-text-color);
    overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .${p}-menu { position:absolute; top:calc(100% + 4px); right:0; z-index:5; display:flex; flex-direction:column; min-width:170px;
    padding:4px 0; border-radius:var(--ha-card-border-radius, 12px); background:var(--card-background-color, #fff);
    box-shadow:0 4px 16px rgba(0,0,0,.25); }
  .${p}-menu.up { top:auto; bottom:calc(100% + 4px); }
  .${p}-menu button { position:relative; display:flex; align-items:center; gap:12px; height:44px; padding:0 16px; border:0;
    background:none; color:var(--primary-text-color); cursor:pointer; font:inherit; font-size:var(--ha-font-size-m, 14px);
    text-align:start; white-space:nowrap; --mdc-icon-size:20px; }
  .${p}-menu button:hover { background:var(--secondary-background-color); }
  .${p}-menu button > * { position:relative; }
  .${p}-menu button ha-icon { color:var(--tile-color); }
  .${p}-menu button[aria-checked="true"] { font-weight:var(--ha-font-weight-medium, 500); }
  .${p}-menu button[aria-checked="true"]::before { content:''; position:absolute; inset:0; background:var(--tile-color); opacity:.15; }
`;

const ROOMS_CARD_STYLE = `${tileCss('rc')}
  :host { display:block; }
  ha-card { display:block; padding:4px 10px; }
  .rc-row { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:8px; padding:6px 0; }
  .rc-ctrl { display:flex; align-items:center; gap:4px; }
  .rc-row + .rc-row { border-top:1px solid var(--divider-color); }
  .rc-main { display:grid; grid-template-columns:36px minmax(0,1fr); align-items:center; gap:0 10px; cursor:pointer;
    min-width:0; -webkit-tap-highlight-color:transparent; }
  .rc-main:hover .rc-badge::before { opacity:.35; }
  .rc-text { min-width:0; }
  .rc-line { display:flex; align-items:baseline; gap:6px; min-width:0; }
  .rc-temp { font-size:var(--ha-font-size-m, 14px); color:var(--secondary-text-color); font-variant-numeric:tabular-nums; white-space:nowrap; }
  /* One height for every row: the cross of an override must not make its row taller */
  .rc-sub { display:flex; align-items:center; gap:4px; min-width:0; height:20px; }
  /* The HVAC mode: a round button in the color of the mode, its popover under it */
  .rc-mode-wrap { position:relative; }
  .rc-mode { position:relative; width:34px; height:34px; padding:0; border:1px solid var(--divider-color); border-radius:18px;
    background:none; color:var(--tile-color); cursor:pointer; display:flex; align-items:center; justify-content:center;
    --mdc-icon-size:20px; }
  .rc-mode:hover, .rc-mode[aria-expanded="true"] { background:var(--secondary-background-color); }
  /* Heating or cooling: the button filled with the color of its mode, its icon white */
  .rc-mode.active { background:var(--tile-color); border-color:var(--tile-color); color:var(--text-primary-color, #fff); }
  .rc-mode.active:hover, .rc-mode.active[aria-expanded="true"] { background:var(--tile-color); filter:brightness(1.1); }
  /* At rest, the room's icon is in the color of the text: HA's icon color is a bluish grey */
  .rc-badge:not([style]) { color:var(--primary-text-color); }
  .rc-badge:not([style])::before { background:var(--primary-text-color); opacity:.08; }
  .rc-state i { display:inline-block; width:8px; height:8px; border-radius:2px; margin-right:5px; vertical-align:0; }
  .rc-override { display:inline-block; max-width:100%; box-sizing:border-box; padding:0 6px; border-radius:8px;
    color:#fff; font-weight:var(--ha-font-weight-medium, 500); overflow:hidden; text-overflow:ellipsis; vertical-align:middle;
    background:${OVERRIDE_STRIPES}; }
  .rc-row.paused .rc-name, .rc-row.paused .rc-temp { color:var(--disabled-text-color, var(--secondary-text-color)); }
  /* 20px drawn, 36px to tap: the rest of its target overflows the line */
  .rc-x { position:relative; flex:none; width:20px; height:20px; padding:0; border:0; border-radius:50%; background:none;
    color:var(--secondary-text-color); cursor:pointer; font:inherit; font-size:13px; line-height:20px; }
  .rc-x::after { content:''; position:absolute; inset:-8px; }
  .rc-x:hover { background:var(--secondary-background-color); }
  .rc-step { display:flex; align-items:center; border:1px solid var(--divider-color); border-radius:18px; }
  .rc-step button { width:32px; height:34px; padding:0; border:0; border-radius:50%; background:none; cursor:pointer;
    color:var(--primary-text-color); font:inherit; font-size:18px; line-height:34px; }
  .rc-step button:hover { background:var(--secondary-background-color); }
  .rc-value { min-width:2.5em; text-align:center; font-variant-numeric:tabular-nums; font-weight:500; }
  .msg { color:var(--secondary-text-color); font-size:.92em; padding:8px 0; }
`;

class ChauffageRoomsCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement('chauffage-rooms-card-editor');
  }

  // A new card: every scheduled thermostat
  static async getStubConfig() {
    return {};
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._pending = {}; // entity → the setpoint tapped, shown until the thermostat answers
    this._sentFrom = {}; // entity → the thermostat's setpoint when the one tapped was sent
    this._timers = {};
    linksByKeyboard(this.shadowRoot);
    this.shadowRoot.addEventListener('click', (e) => this._onClick(e));
    // A tap outside the card closes the popover of the HVAC modes
    this._outside = (e) => {
      if (this._modesOpen && !e.composedPath().includes(this)) { this._modesOpen = null; this._html = null; this._render(); }
    };
  }

  setConfig(config) {
    this._config = config || {};
    this._html = null;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._unlisten && dataSource(hass).available) {
      this._unlisten = INTEGRATION.listen(() => { if (this._hass) this.hass = this._hass; });
    }
    if (this._config) this._render();
  }

  connectedCallback() {
    document.addEventListener('click', this._outside);
    if (this._hass && !this._unlisten && dataSource(this._hass).available) this.hass = this._hass;
  }

  disconnectedCallback() {
    document.removeEventListener('click', this._outside);
    if (this._unlisten) this._unlisten();
    this._unlisten = null;
  }

  getCardSize() {
    return 1 + this._entries().length;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  // The thermostats of its rows: the ones listed in the card, else every one Chauffage schedules
  _entries() {
    const listed = (this._config && this._config.thermostats) || [];
    if (listed.length) return listed.map((t) => (typeof t === 'string' ? { entity: t } : { ...t }));
    return this._hass ? dataSource(this._hass).scheduled().map((entity) => ({ entity })) : [];
  }

  _render() {
    const hass = this._hass;
    const loc = makeLocale(hass, this._config.language);
    const src = dataSource(hass);
    const notice = sourceNotice(src);
    const html = notice
      ? (notice.loading ? '' : `<div class="msg">${esc(loc.t(notice.text))}</div>`)
      : this._entries().map((e) => this._rowHtml(e, loc, src)).join('');
    // Drawn again only when a row changes: a thermostat reports every minute
    if (html === this._html && this.shadowRoot.querySelector('ha-card')) return this._fillIcons();
    this._html = html;
    fillCard(this.shadowRoot, ROOMS_CARD_STYLE, html);
    this._fillIcons();
    this._placePopover();
  }

  // The popover of the HVAC modes opens upward when the screen has no room for it below
  _placePopover() {
    const popover = this.shadowRoot.querySelector('.rc-menu');
    if (!popover) return;
    const r = popover.getBoundingClientRect();
    if (r.bottom > window.innerHeight && r.top - r.height - 48 > 0) popover.classList.add('up');
  }

  // The icon of a thermostat: the one given in the card, else Home Assistant's for its state
  _fillIcons() {
    // Before Home Assistant defines ha-state-icon, a property set on it would hide its own: drawn
    // again once it is defined
    if (!customElements.get('ha-state-icon')) {
      if (!this._iconsAwaited) {
        this._iconsAwaited = true;
        customElements.whenDefined('ha-state-icon').then(() => { this._html = null; if (this._hass) this._render(); });
      }
      return;
    }
    this.shadowRoot.querySelectorAll('ha-state-icon.rc-icon:not([icon])').forEach((el) => {
      el.hass = this._hass;
      el.stateObj = this._hass.states[el.closest('.rc-row').dataset.entity];
    });
  }

  _rowHtml(entry, loc, src) {
    const hass = this._hass;
    const t = loc.t;
    const entity = entry.entity;
    const st = hass.states[entity];
    const icon = `<ha-state-icon class="rc-icon"${entry.icon ? ` icon="${esc(entry.icon)}"` : ''}></ha-state-icon>`;
    if (!st) {
      return `<div class="rc-row" data-entity="${esc(entity)}"><div class="rc-main"><span class="rc-badge">${icon}</span><div class="rc-text">
        <div class="rc-name">${esc(entry.name || entity)}</div>
        <div class="rc-state">${esc(t('entityMissing', { entity }))}</div></div></div></div>`;
    }
    const a = st.attributes;
    const paused = src.paused(entity);
    const d = !paused ? filterActive(src.overrides())[entity] : null;
    // The setpoint tapped is shown until the thermostat answers: with that setpoint, or with
    // another one (rounded, or set back), which it then shows
    if (entity in this._sentFrom && (a.temperature === this._pending[entity] || a.temperature !== this._sentFrom[entity])) {
      delete this._pending[entity];
      delete this._sentFrom[entity];
    }
    const off = st.state === 'off';
    const measured = a.current_temperature != null ? `${loc.number(a.current_temperature)}°` : '';
    const { html: state, action } = this._stateOf(entity, st, d, paused, loc, src);
    const setpoint = this._pending[entity] ?? a.temperature;
    // No − and + in fan-only or dry mode: the setpoint does nothing there
    const stepper = !off && !['fan_only', 'dry'].includes(st.state) && typeof a.temperature === 'number'
      ? `<div class="rc-step">
          <button type="button" data-delta="-1" aria-label="−">−</button>
          <span class="rc-value">${esc(loc.number(setpoint))}°</span>
          <button type="button" data-delta="1" aria-label="+">+</button>
        </div>` : '';
    // The HVAC mode, in a popover under its button, on a thermostat that has more than one. Not on
    // a thermostat off to protect itself (its window, its auto start/stop): turned on by hand, it
    // would stop protecting itself
    const modes = (a.hvac_modes || []).map(String);
    let mode = '';
    if (modes.length > 1 && !(off && src.cause(entity))) {
      // Filled while the thermostat heats or cools, as it says (hvac_action); empty at its setpoint
      const doing = activityMode(st);
      const active = !!a.hvac_action && doing !== 'off';
      const open = this._modesOpen === entity;
      const popover = open
        ? `<div class="rc-menu" role="menu">${modes.map((m) => `<button type="button" role="menuitemradio" aria-checked="${m === st.state}" data-hvac-mode="${esc(m)}" style="--tile-color:${tileColor(m)}">${hvacIcon(m)}${esc(modeName(loc, m))}</button>`).join('')}</div>`
        : '';
      mode = `<div class="rc-mode-wrap"><button type="button" class="rc-mode${active ? ' active' : ''}" data-mode-button aria-haspopup="menu" aria-expanded="${open}" aria-label="${esc(t('hvacModeLabel'))}" title="${esc(`${t('hvacModeLabel')} · ${modeName(loc, st.state)}`)}" style="--tile-color:${tileColor(st.state)}">${hvacIcon(st.state)}</button>${popover}</div>`;
    }
    // The room's icon is in color while the thermostat heats or cools, else in the color of the
    // text, never grey
    const doingNow = activityMode(st);
    const badge = a.hvac_action && doingNow !== 'off'
      ? `<span class="rc-badge" style="--tile-color:${tileColor(doingNow)}">${icon}</span>`
      : `<span class="rc-badge">${icon}</span>`;
    const cls = ['rc-row', d ? 'override' : '', paused ? 'paused' : ''].filter(Boolean).join(' ');
    return `<div class="${cls}" data-entity="${esc(entity)}">
      <div class="rc-main" role="link" tabindex="0" title="${esc(t('openThermostat'))}">${badge}<div class="rc-text">
        <div class="rc-line"><span class="rc-name">${esc(thermostatName(hass, entity, entry.name))}</span>
          <span class="rc-temp">${measured}</span></div>
        <div class="rc-sub"><span class="rc-state">${state}</span>${action}</div>
      </div></div>
      <div class="rc-ctrl">${mode}${stepper}</div>
    </div>`;
  }

  // What the thermostat does now, in a few words, and the button that ends it, if any: an override
  // until its end, a pause, a protection (a window), else the preset of its schedule and what comes
  // next
  _stateOf(entity, st, d, paused, loc, src) {
    const t = loc.t;
    const hass = this._hass;
    const dot = (color) => (color ? `<i style="background:${color}"></i>` : '');
    if (paused) {
      return { html: esc(t('paused')), action: `<button type="button" class="rc-x" data-resume-control aria-label="${esc(t('resumeShort'))}" title="${esc(t('resumeShort'))}">▶</button>` };
    }
    const presets = presetsOf(src, loc);
    if (d) {
      const isTemperature = d.target && targetKind(d.target) === 'temperature' && !presets.some((p) => p.id === d.preset);
      const label = isTemperature ? '' : overrideLabel(d, loc, presets);
      const until = `${t('until')} ${soonText(parseDate(d.end), loc)}`;
      return {
        html: `<span class="rc-override">${esc(`⏱ ${label ? `${label} ` : ''}${until}`)}</span>`,
        action: `<button type="button" class="rc-x" data-resume-schedule aria-label="${esc(t('resume'))}" title="${esc(t('resume'))}">✕</button>`,
      };
    }
    const cause = causeText(src, entity, loc, null);
    if (cause) return { html: `${dot(OFF_COLOR)}${esc(capitalize(cause.short))}`, action: '' };
    const plan = src.planned(entity);
    if (st.state === 'off' || (plan && plan.hvac_mode === 'off')) return { html: `${dot(OFF_COLOR)}${esc(modeName(loc, 'off'))}`, action: '' };
    if (!plan || (!plan.preset && !NO_PRESET_MODES.includes(plan.hvac_mode))) {
      const a = st.attributes;
      const label = a.preset_mode && !MANUAL_PRESETS.includes(String(a.preset_mode).toLowerCase()) ? loc.preset(a.preset_mode) : '';
      return { html: esc(label), action: '' };
    }
    const named = hasModeRow(hass, entity);
    const name = (mode, preset) => (NO_PRESET_MODES.includes(mode) ? modeName(loc, mode)
      : preset ? `${named && SETPOINT_MODES.includes(mode) ? `${modeName(loc, mode)} · ` : ''}${presetOf(presets, preset, loc).name}` : '');
    const color = NO_PRESET_MODES.includes(plan.hvac_mode) ? hvacColor(plan.hvac_mode)
      : named && SETPOINT_MODES.includes(plan.hvac_mode) ? presetColorIn(presetOf(presets, plan.preset, loc), plan.hvac_mode)
        : presetOf(presets, plan.preset, loc).color;
    const current = name(plan.hvac_mode, plan.preset);
    const start = plan.next_start ? parseDate(plan.next_start) : null;
    // The mode is said once when it does not change: "Heat · Eco → Comfort 17:30"
    const next = !start ? '' : plan.next_hvac_mode === plan.hvac_mode && plan.next_preset
      ? presetOf(presets, plan.next_preset, loc).name : name(plan.next_hvac_mode, plan.next_preset);
    const text = next ? t('thenAt', { current, next, time: soonText(start, loc) }) : current;
    return { html: `${dot(color)}${esc(text)}`, action: '' };
  }

  _onClick(e) {
    const hass = this._hass;
    const rowEl = e.target.closest('.rc-row');
    if (!rowEl || !hass) return;
    const entity = rowEl.dataset.entity;
    const src = dataSource(hass);
    const loc = makeLocale(hass, this._config.language);
    const st = hass.states[entity];
    const redraw = () => { this._html = null; this._render(); };
    const failed = () => { delete this._pending[entity]; redraw(); };
    const setMode = (mode) => hass.callService('climate', 'set_hvac_mode', { entity_id: entity, hvac_mode: mode }).catch(redraw);
    const step = e.target.closest('[data-delta]');
    if (step) {
      const shown = this._pending[entity] ?? st.attributes.temperature;
      const value = fitTemperature(hass, entity, shown + Number(step.dataset.delta) * stepOf(hass, entity));
      this._pending[entity] = value;
      delete this._sentFrom[entity]; // a new value, not sent yet
      const field = rowEl.querySelector('.rc-value');
      if (field) field.textContent = `${loc.number(value)}°`;
      clearTimeout(this._timers[entity]);
      this._timers[entity] = setTimeout(() => this._sendSetpoint(entity), ROOMS_SEND_DELAY);
      return;
    }
    const chip = e.target.closest('[data-hvac-mode]');
    if (chip) {
      this._modesOpen = null;
      redraw();
      return setMode(chip.dataset.hvacMode);
    }
    if (e.target.closest('[data-mode-button]')) {
      // Opens its popover, closes it on a second tap; one popover at a time
      this._modesOpen = this._modesOpen === entity ? null : entity;
      return redraw();
    }
    // Any other tap closes the popover, then does what it does
    if (this._modesOpen) { this._modesOpen = null; redraw(); }
    if (e.target.closest('[data-resume-schedule]')) return src.setOverride(entity, null).catch(failed);
    if (e.target.closest('[data-resume-control]')) return src.setPaused(entity, false).catch(failed);
    if (e.target.closest('.rc-main')) openMoreInfo(this, entity);
  }

  // The setpoint tapped, set on the thermostat as a change by hand: Chauffage makes it an
  // override, as from the thermostat's own dial
  _sendSetpoint(entity) {
    const hass = this._hass;
    const value = this._pending[entity];
    if (!hass || value === undefined) return;
    const forget = () => {
      delete this._pending[entity];
      delete this._sentFrom[entity];
      this._html = null;
      if (this._hass) this._render();
    };
    const st = hass.states[entity];
    this._sentFrom[entity] = st ? st.attributes.temperature : undefined;
    hass.callService('climate', 'set_temperature', { entity_id: entity, temperature: value }).catch(forget);
    // A thermostat that never answers: its own setpoint again after a while
    this._timers[entity] = setTimeout(() => { if (this._pending[entity] === value && entity in this._sentFrom) forget(); }, ROOMS_ANSWER_DELAY);
  }
}

// =====================================================================
//  Summary card (custom:chauffage-summary-card): a floor or the house in one row, drawn like
//  Home Assistant's Tile card. Its temperature, how many thermostats heat, the overrides and the
//  thermostats paused; the schedules, activated through the select of the active schedule. A tap
//  elsewhere does the card's action (`tap_action`), a pop-up of the rooms for example.
// =====================================================================

const SUMMARY_CARD_STYLE = `${tileCss('sc')}
  :host { display:block; }
  ha-card { display:flex; align-items:center; gap:8px; padding:10px 12px; }
  .sc-main { flex:1 1 0; display:grid; grid-template-columns:36px minmax(0,1fr); align-items:center; gap:0 10px;
    min-width:0; -webkit-tap-highlight-color:transparent; }
  .sc-main.action { cursor:pointer; }
  .sc-text { min-width:0; }
  /* One button with the active schedule, outlined like the HVAC mode button of the rooms card */
  .sc-pick { position:relative; flex:none; max-width:45%; margin-left:auto; }
  .sc-pick > button { display:flex; align-items:center; gap:4px; max-width:100%; height:34px; padding:0 4px 0 10px;
    border:1px solid var(--divider-color); border-radius:18px; background:none; color:var(--primary-text-color); cursor:pointer;
    font:inherit; font-size:var(--ha-font-size-s, 12px); --mdc-icon-size:18px; }
  .sc-pick > button:hover, .sc-pick > button[aria-expanded="true"] { background:var(--secondary-background-color); }
  .sc-pick > button > * { flex:none; }
  .sc-pick > button > span { flex:0 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .sc-menu { --tile-color:var(--primary-color); }
  /* What its thermostats measure, at its right end: the temperatures as a name, the humidity as a state */
  .sc-measures { flex:none; display:flex; flex-direction:column; align-items:flex-end; font-variant-numeric:tabular-nums; }
  .sc-measures > div { display:flex; align-items:center; gap:2px; }
  .sc-measures ha-icon { color:var(--secondary-text-color); --mdc-icon-size:16px; }
  .sc-humidity { color:var(--secondary-text-color); }
  .msg { color:var(--secondary-text-color); font-size:.92em; }
`;

class ChauffageSummaryCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement('chauffage-summary-card-editor');
  }

  // A new card: the whole house, every scheduled thermostat
  static async getStubConfig() {
    return {};
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.addEventListener('click', (e) => this._onClick(e));
    this.shadowRoot.addEventListener('keydown', (e) => this._onKey(e));
    // A tap outside the card closes the menu of the schedules
    this._outside = (e) => {
      if (this._menuOpen && !e.composedPath().includes(this)) { this._menuOpen = false; this._render(); }
    };
  }

  setConfig(config) {
    this._config = config || {};
    this._html = null;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._unlisten && dataSource(hass).available) {
      this._unlisten = INTEGRATION.listen(() => { if (this._hass) this.hass = this._hass; });
    }
    if (this._config) this._render();
  }

  connectedCallback() {
    document.addEventListener('click', this._outside);
    if (this._hass && !this._unlisten && dataSource(this._hass).available) this.hass = this._hass;
  }

  disconnectedCallback() {
    document.removeEventListener('click', this._outside);
    if (this._unlisten) this._unlisten();
    this._unlisten = null;
  }

  getCardSize() {
    return 1;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: 'auto' };
  }

  // Its thermostats: the ones listed in the card, else every one Chauffage schedules
  _thermostats() {
    const listed = this._config.thermostats || [];
    const entities = listed.length ? listed.map((t) => (typeof t === 'string' ? t : t.entity)) : dataSource(this._hass).scheduled();
    return entities.filter((e) => this._hass.states[e]);
  }

  _render() {
    const hass = this._hass;
    const loc = makeLocale(hass, this._config.language);
    const t = loc.t;
    const src = dataSource(hass);
    const notice = sourceNotice(src);
    let html;
    if (notice) html = notice.loading ? '' : `<div class="msg">${esc(t(notice.text))}</div>`;
    else {
      const thermostats = this._thermostats();
      const overrides = filterActive(src.overrides());
      const doing = (action) => thermostats.filter((e) => hass.states[e].attributes.hvac_action === action).length;
      const heating = doing('heating');
      const cooling = doing('cooling');
      const overridden = thermostats.filter((e) => overrides[e] && !src.paused(e)).length;
      const paused = thermostats.filter((e) => src.paused(e)).length;
      const count = (n, one, many) => (n === 1 ? t(one) : t(many, { n }));
      const status = [heating ? count(heating, 'heatingOne', 'heatingMany') : cooling ? '' : t('heatingNone'),
        cooling ? count(cooling, 'coolingOne', 'coolingMany') : '',
        overridden ? count(overridden, 'overridesOne', 'overridesMany') : '',
        paused ? count(paused, 'pausedOne', 'pausedMany') : ''].filter(Boolean).join(' · ');
      const action = this._config.tap_action && this._config.tap_action.action !== 'none';
      const select = src.scheduleSelect();
      const active = src.activeSchedule();
      const label = (id) => {
        const icon = src.scheduleIcon(id);
        return `${icon ? `<ha-icon icon="${esc(icon)}"></ha-icon>` : ''}<span>${esc(src.scheduleName(id))}</span>`;
      };
      // One button with the active schedule opens a menu of them: the card keeps one line on a
      // phone. The admin may hide it (`show_schedules: false`)
      const ids = select && this._config.show_schedules !== false ? src.schedules() : [];
      const menu = this._menuOpen
        ? `<div class="sc-menu" role="menu">${ids.map((id) => `<button type="button" role="menuitemradio" data-schedule="${esc(id)}" aria-checked="${id === active}">${label(id)}</button>`).join('')}</div>`
        : '';
      const pick = ids.length
        ? `<div class="sc-pick"><button type="button" data-schedules-button aria-haspopup="menu" aria-expanded="${!!this._menuOpen}" aria-label="${esc(t('activeSchedule'))}" title="${esc(t('activeSchedule'))}">${active ? label(active) : ''}<ha-icon icon="mdi:menu-down"></ha-icon></button>${menu}</div>`
        : '';
      html = `<div class="sc-main${action ? ' action' : ''}"${action ? ' role="button" tabindex="0"' : ''}>
          <span class="sc-badge" style="--tile-color:${tileColor(heating ? 'heat' : cooling ? 'cool' : 'off')}"><ha-icon icon="${esc(this._config.icon || 'mdi:home-thermometer')}"></ha-icon></span>
          <div class="sc-text">
            <div class="sc-line"><span class="sc-name">${esc(this._config.name || t('summaryDefaultName'))}</span></div>
            <div class="sc-state">${esc(status)}</div>
          </div>
        </div>
        ${pick}${this._measuresHtml(loc, thermostats)}`;
    }
    if (html === this._html && this.shadowRoot.querySelector('ha-card')) return;
    this._html = html;
    fillCard(this.shadowRoot, SUMMARY_CARD_STYLE, html);
    // The menu opens upward when the screen has no room for it below
    const popover = this.shadowRoot.querySelector('.sc-menu');
    if (popover) {
      const r = popover.getBoundingClientRect();
      if (r.bottom > window.innerHeight && r.top - r.height - 48 > 0) popover.classList.add('up');
    }
  }

  // What its thermostats measure: the range of their temperatures ("19–20,1°"), and under it the
  // range of their humidity when they report it ("56–61 %"), each with its icon
  _measuresHtml(loc, thermostats) {
    const range = (attribute, round, unit) => {
      const measured = thermostats.map((e) => this._hass.states[e].attributes[attribute])
        .filter((v) => v != null && v !== '').map(Number).filter(Number.isFinite).map(round);
      if (!measured.length) return '';
      const low = Math.min(...measured);
      const high = Math.max(...measured);
      return low === high ? `${loc.number(low)}${unit}` : `${loc.number(low)}–${loc.number(high)}${unit}`;
    };
    const line = (cls, icon, value) => (value ? `<div class="${cls}"><ha-icon icon="${icon}"></ha-icon>${esc(value)}</div>` : '');
    const html = line('sc-temperature sc-name', 'mdi:thermometer', range('current_temperature', (v) => Math.round(v * 10) / 10, '°'))
      + line('sc-humidity sc-state', 'mdi:water-percent', range('current_humidity', Math.round, ' %'));
    return html ? `<div class="sc-measures">${html}</div>` : '';
  }

  _onClick(e) {
    const hass = this._hass;
    if (!hass) return;
    if (e.target.closest('[data-schedules-button]')) {
      this._menuOpen = !this._menuOpen;
      return this._render();
    }
    const chip = e.target.closest('[data-schedule]');
    if (this._menuOpen) { this._menuOpen = false; this._render(); }
    if (chip) {
      const src = dataSource(hass);
      hass.callService('select', 'select_option', { entity_id: src.scheduleSelect(), option: src.scheduleName(chip.dataset.schedule) });
      return;
    }
    if (e.target.closest('.sc-main')) this._tap();
  }

  // Enter or Space on the card does its action, as a tap
  _onKey(e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.closest || !e.target.closest('.sc-main')) return;
    e.preventDefault();
    this._tap();
  }

  // The card's action (`tap_action`), through Home Assistant's own handler of card actions
  _tap() {
    const tap = this._config.tap_action;
    if (!tap || tap.action === 'none') return;
    this.dispatchEvent(new CustomEvent('hass-action', { detail: { config: { tap_action: tap }, action: 'tap' }, bubbles: true, composed: true }));
  }
}

// =====================================================================
//  Visual editor of the card (dashboard → edit card), laid out like Home Assistant's own card
//  editors (Entities, Tile…): one row per thermostat (drag handle, picker, remove, edit); the
//  edit button opens the thermostat's page, with its optional name. Built on HA's elements
//  (<ha-entity-picker>, <ha-sortable>, <ha-form>…), already loaded in the card editor dialog.
//  Options it does not show (written in YAML, like `language`) are kept as they are.
// =====================================================================

const EDITOR_STEPS = [5, 10, 15, 30];
const MDI = {
  drag: 'M21,11H3V9H21V11M21,13H3V15H21V13Z',
  close: 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z',
  pencil: 'M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z',
};
const EDITOR_CSS = `
  .removed-note, .renamed-note { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0 0; padding: 8px 12px;
    border-radius: 8px; background: rgba(var(--rgb-warning-color, 255, 166, 0), .15); }
  .renamed-note { margin: 4px 0 0; }
  .renamed-note span { flex: 1 1 200px; }
  .renamed-note button { font: inherit; padding: 4px 10px; border-radius: 8px; border: 1px solid var(--divider-color);
    background: var(--card-background-color); color: var(--primary-text-color); cursor: pointer; }
  h3 { margin: 0 0 8px; font-size: 1em; font-weight: 500; }
  .thermostat { display: flex; align-items: center; gap: 4px; }
  .thermostat + .thermostat { margin-top: 8px; }
  .handle { cursor: move; padding: 8px 4px; color: var(--secondary-text-color); display: flex; }
  .picker { flex: 1; min-width: 0; }
  .picker ha-entity-picker { display: block; }
  .custom-name { font-size: .85em; color: var(--secondary-text-color); padding: 2px 0 0 12px; }
  .add { display: block; margin: 12px 0 24px; }
  .header { display: flex; align-items: center; gap: 4px; margin-bottom: 8px; font-size: 1.1em; }
`;

class ChauffageProgrammeCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._editing = null; // index of the thermostat whose page is open
    this._built = null; // what the DOM shows: rebuilt only when it changes (keeps the focus)
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  setConfig(config) {
    this._config = config;
    // The thermostats when the editor opened (HA gives each change back through setConfig)
    if (!this._initial) this._initial = this._thermostats().map((t) => t.entity);
    this._render();
  }

  _thermostats() {
    return ((this._config && this._config.thermostats) || []).map((t) => (typeof t === 'string' ? { entity: t } : { ...t }));
  }

  _defaultName(entity) {
    return entity ? thermostatName(this._hass, entity) : '';
  }

  // Name shown under a row: only a name of the card's config that changes the thermostat's own
  _shownName(t) {
    const shown = t.name ? thermostatName(this._hass, t.entity, t.name) : null;
    return shown !== this._defaultName(t.entity) ? shown : null;
  }

  // HA's own name field (entity_name selector, from 2025.11): text, or pieces such as the area
  _haNameField() {
    return haAtLeast(this._hass, 2025, 11);
  }

  _render() {
    if (!this._config) return;
    const thermostats = this._thermostats();
    if (this._editing !== null && !thermostats[this._editing]) this._editing = null;
    const loc = makeLocale(this._hass);
    // The thermostat's page keeps its form while its fields change; the list is rebuilt
    const shape = JSON.stringify(this._editing !== null
      ? ['page', this._editing, loc.signature, this._haNameField()]
      : ['list', thermostats, thermostats.map((t) => [this._shownName(t), this._renamedTo(t.entity)]), loc.signature, this._removedScheduled()]);
    if (shape !== this._built) {
      this._built = shape;
      this.shadowRoot.replaceChildren();
      const style = document.createElement('style');
      style.textContent = EDITOR_CSS;
      this.shadowRoot.appendChild(style);
      if (this._editing !== null) this._buildPage(loc);
      else this._buildList(loc, thermostats);
    }
    for (const el of this.shadowRoot.querySelectorAll('ha-entity-picker, ha-form')) el.hass = this._hass;
    if (this._editing !== null) this._page.data = this._pageData(thermostats[this._editing]);
    else if (this._options) {
      const c = this._config;
      this._options.data = { show_all: c.show === 'all', step: String(c.step || 15) };
    }
  }

  // What a thermostat's page shows: its entity and its optional name
  _pageData(t) {
    return this._haNameField()
      ? { entity: t.entity, ...(t.name !== undefined ? { name: t.name } : {}) }
      : { entity: t.entity, name: typeof t.name === 'string' ? t.name : '' };
  }

  _pageSchema() {
    return [
      { name: 'entity', required: true, selector: { entity: { domain: 'climate' } } },
      this._haNameField()
        ? { name: 'name', selector: { entity_name: {} }, context: { entity: 'entity' } }
        : { name: 'name', selector: { text: {} } },
    ];
  }

  _listTitle(loc) {
    return loc.t('editorThermostats');
  }

  // A note under the list, if any
  _listNote() {
    return null;
  }

  // The card's options under the list: whether every thermostat shows at first, the time step
  _buildOptions(loc) {
    const options = document.createElement('ha-form');
    options.className = 'options';
    options.schema = [
      { name: 'show_all', selector: { boolean: {} } },
      { name: 'step', required: true, selector: { select: { mode: 'dropdown', options: EDITOR_STEPS.map((s) => ({ value: String(s), label: String(s) })) } } },
    ];
    options.computeLabel = (s) => loc.t({ show_all: 'editorShowAll', step: 'editorStep' }[s.name]);
    options.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      const config = { ...this._config };
      if (e.detail.value.show_all) config.show = 'all';
      else if (config.show === 'all') delete config.show;
      const step = Number(e.detail.value.step);
      if (step && step !== 15) config.step = step;
      else delete config.step;
      this._emit(config);
    });
    return options;
  }

  _button(cls, label, path, onClick) {
    const b = document.createElement('ha-icon-button');
    b.className = cls;
    b.label = label;
    b.path = path;
    b.addEventListener('click', onClick);
    return b;
  }

  _picker(cls, onChange) {
    const p = document.createElement('ha-entity-picker');
    p.className = cls;
    p.includeDomains = ['climate'];
    p.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      onChange(e.detail.value);
    });
    return p;
  }

  _renamedTo(entity) {
    return this._hass ? renamedTo(this._hass, dataSource(this._hass), entity) : null;
  }

  // Thermostats removed from the card while it is edited that Chauffage schedules: removing one
  // from a card does not stop its schedule (docs/decisions.md, "Scheduled thermostats")
  _removedScheduled() {
    if (!this._hass) return [];
    const now = this._thermostats().map((t) => t.entity);
    const scheduled = dataSource(this._hass).scheduled();
    return this._initial.filter((e) => !now.includes(e) && scheduled.includes(e));
  }

  _buildList(loc, thermostats) {
    const title = document.createElement('h3');
    title.textContent = this._listTitle(loc);
    const sortable = document.createElement('ha-sortable');
    sortable.setAttribute('handle-selector', '.handle');
    sortable.addEventListener('item-moved', (e) => {
      e.stopPropagation();
      const list = this._thermostats();
      list.splice(e.detail.newIndex, 0, list.splice(e.detail.oldIndex, 1)[0]);
      this._setThermostats(list);
    });
    const container = document.createElement('div');
    thermostats.forEach((t, i) => {
      const row = document.createElement('div');
      row.className = 'thermostat';
      const handle = document.createElement('div');
      handle.className = 'handle';
      const icon = document.createElement('ha-svg-icon');
      icon.path = MDI.drag;
      handle.appendChild(icon);
      const cell = document.createElement('div');
      cell.className = 'picker';
      const picker = this._picker('', (entity) => {
        const list = this._thermostats();
        if (entity) list[i].entity = entity;
        else list.splice(i, 1);
        this._setThermostats(list);
      });
      picker.value = t.entity;
      picker.hideClearIcon = true;
      cell.appendChild(picker);
      const shown = this._shownName(t);
      if (shown) {
        const name = document.createElement('div');
        name.className = 'custom-name';
        name.textContent = loc.t('editorShownAs', { name: shown });
        cell.appendChild(name);
      }
      const to = this._renamedTo(t.entity);
      if (to) {
        const note = document.createElement('div');
        note.className = 'renamed-note';
        const text = document.createElement('span');
        text.textContent = loc.t('editorRenamed', { entity: to });
        const button = document.createElement('button');
        button.textContent = loc.t('editorUseNewId');
        button.addEventListener('click', () => {
          const list = this._thermostats();
          list[i].entity = to;
          this._setThermostats(list);
        });
        note.append(text, button);
        cell.appendChild(note);
      }
      row.append(handle, cell,
        this._button('remove', loc.t('editorRemove'), MDI.close, () => {
          const list = this._thermostats();
          list.splice(i, 1);
          this._setThermostats(list);
        }),
        this._button('edit', loc.t('editorEdit'), MDI.pencil, () => {
          this._editing = i;
          this._render();
        }));
      container.appendChild(row);
    });
    sortable.appendChild(container);
    const removed = this._removedScheduled().map((entity) => {
      const note = document.createElement('div');
      note.className = 'removed-note';
      note.textContent = loc.t('editorRemovedScheduled', { name: this._defaultName(entity) });
      return note;
    });
    const add = this._picker('add', (entity) => {
      if (!entity) return;
      add.value = '';
      this._setThermostats([...this._thermostats(), { entity }]);
    });
    add.setAttribute('add-button', '');
    this._options = this._buildOptions(loc);
    const note = this._listNote(loc, thermostats);
    this.shadowRoot.append(title, sortable, ...(note ? [note] : []), ...removed, add, ...(this._options ? [this._options] : []));
  }

  _buildPage(loc) {
    const header = document.createElement('div');
    header.className = 'header';
    const back = document.createElement('ha-icon-button-prev');
    back.label = loc.t('editorBack');
    back.addEventListener('click', () => {
      this._editing = null;
      this._render();
    });
    const title = document.createElement('span');
    title.textContent = loc.t('editorThermostat');
    header.append(back, title);
    const form = document.createElement('ha-form');
    form.schema = this._pageSchema();
    form.computeLabel = (s) => loc.t({ name: 'editorName', icon: 'editorIcon' }[s.name] || 'editorThermostat');
    form.computeHelper = (s) => (s.name === 'name' && !this._haNameField() ? loc.t('editorNameDefault', { name: this._defaultName(form.data && form.data.entity) }) : undefined);
    form.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      const list = this._thermostats();
      const t = list[this._editing];
      if (e.detail.value.entity) t.entity = e.detail.value.entity;
      // An option emptied is left out: the thermostat's own name or icon
      for (const { name: key } of form.schema.filter((s) => s.name !== 'entity')) {
        const v = e.detail.value[key];
        if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) delete t[key];
        else t[key] = v;
      }
      this._setThermostats(list);
    });
    this._page = form;
    this.shadowRoot.append(header, form);
  }

  // A thermostat without a name nor other option is written as its entity id alone
  _setThermostats(list) {
    this._emit({ ...this._config, thermostats: list.map((t) => (Object.keys(t).length === 1 ? t.entity : t)) });
  }

  _emit(config) {
    this._config = config;
    this._render();
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
  }
}

// The rooms card's editor: the schedule card's list of thermostats, a thermostat's page with its
// icon too, and no option of the schedule card. An empty list shows every scheduled thermostat
class ChauffageRoomsCardEditor extends ChauffageProgrammeCardEditor {
  _listTitle(loc) {
    return loc.t('editorThermostatsOptional');
  }

  _listNote(loc, thermostats) {
    if (thermostats.length) return null;
    const note = document.createElement('div');
    note.className = 'all-note custom-name';
    note.textContent = loc.t('editorAllScheduled');
    return note;
  }

  _buildOptions() {
    return null;
  }

  _removedScheduled() {
    return [];
  }

  _pageSchema() {
    return [...super._pageSchema(), { name: 'icon', selector: { icon: {} } }];
  }

  _pageData(t) {
    return { ...super._pageData(t), icon: t.icon || '' };
  }
}

// The summary card's editor: one form, as Home Assistant's own card editors. Options written in
// YAML that it does not show (`language`) are kept; an option emptied is left out
const SUMMARY_FIELDS = ['name', 'icon', 'thermostats', 'show_schedules', 'tap_action'];
class ChauffageSummaryCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  setConfig(config) {
    this._config = config;
    this._render();
  }

  _render() {
    if (!this._config) return;
    const loc = makeLocale(this._hass);
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const config = { ...this._config };
        for (const key of SUMMARY_FIELDS) {
          const v = e.detail.value[key];
          // The menu of the schedules is shown by default: written only when hidden
          if (v === undefined || v === '' || v === null || (Array.isArray(v) && !v.length) || (key === 'show_schedules' && v === true)) delete config[key];
          else config[key] = v;
        }
        this._config = config;
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
      });
      this.shadowRoot.appendChild(this._form);
    }
    const form = this._form;
    form.hass = this._hass;
    form.schema = [
      { name: 'name', selector: { text: {} } },
      { name: 'icon', selector: { icon: {} } },
      { name: 'thermostats', selector: { entity: { domain: 'climate', multiple: true } } },
      { name: 'show_schedules', selector: { boolean: {} } },
      { name: 'tap_action', selector: { ui_action: { default_action: 'none' } } },
    ];
    const labels = { name: 'editorName', icon: 'editorIcon', thermostats: 'editorThermostatsOptional', show_schedules: 'editorShowSchedules', tap_action: 'editorTapAction' };
    form.computeLabel = (s) => loc.t(labels[s.name]);
    form.computeHelper = (s) => (s.name === 'thermostats' && !(this._config.thermostats || []).length ? loc.t('editorAllScheduled') : undefined);
    // The thermostats as entity ids: a name given in YAML is not used by this card
    const c = this._config;
    form.data = { ...Object.fromEntries(SUMMARY_FIELDS.filter((k) => c[k] !== undefined).map((k) => [k, c[k]])),
      ...(c.thermostats ? { thermostats: c.thermostats.map((t) => (typeof t === 'string' ? t : t.entity)) } : {}),
      show_schedules: c.show_schedules !== false };
  }
}

// =====================================================================
//  The settings dialog (#83): Chauffage's settings, on top of the view the user is on. The reason
//  of an override's end opens it (the card's popover, the more-info dialog, the thermostat card),
//  as do the panel's ⚙, its notice and its next steps. Closing it, or the browser's Back, returns
//  to that view as it was: nothing navigates. One section per subject, *Changes by hand* first.
// =====================================================================
const SETTINGS_DIALOG = 'chauffage-settings-dialog';
// The integration's page in Home Assistant: its *Configure* opens the options flow
const INTEGRATION_PAGE = '/config/integrations/integration/chauffage';
// The one-time notice for existing users (#91): a thermostat turned off by hand turns back on at
// the end of its override. 'seen' once closed, or for a new user, who gets the next steps (this
// browser). It links to the overrides page of the docs, in the user's language
const LS_NEW_OFF = 'chauffage-panel:new-off';
const seenNewOff = () => { try { localStorage.setItem(LS_NEW_OFF, 'seen'); } catch (e) { /* ignore */ } };
const DOC_OFF_BY_HAND = {
  en: 'https://github.com/armellarcier/ha-chauffage/blob/main/docs/overrides.md#turn-a-thermostat-off-by-hand',
  fr: 'https://github.com/armellarcier/ha-chauffage/blob/main/docs/overrides.fr.md#%C3%A9teindre-un-thermostat-%C3%A0-la-main',
};
// The notice of the setting *End of a change by hand* for existing users (#83): 'seen' once closed,
// once the settings were opened, or for a new user, who gets the next steps (this browser)
const LS_NEW_SETTING = 'chauffage-panel:override-settings';
// The access level (#99), told once to admins
const LS_NEW_ACCESS = 'chauffage-panel:access-level';
const seenNewSetting = (hass) => {
  try {
    localStorage.setItem(LS_NEW_SETTING, 'seen');
    if (isAdmin(hass)) localStorage.setItem(LS_NEW_ACCESS, 'seen');
  } catch (e) { /* ignore */ }
};

// ---------- the setting Control the HVAC mode (#159) ----------
// Set in the settings dialog: for the house, or for one thermostat from the ⚙ of its page in the
// panel. Before a thermostat loses the control, the slots that change are listed, and the user
// turns it off or cancels. The dialog keeps `_hvacAsk`, `_hvacBusy` and `_hvacError`, and draws
// them again in `_update`.

// The slots that change, by thermostat and schedule, a slot's days together:
// "Lun–Ven · 22:30 · Éteint → supprimé", "Lun–Dim · 06:30 · Confort, Clim → Confort"
function hvacChangesHtml(hass, src, changes) {
  const loc = makeLocale(hass);
  const groups = [];
  for (const c of changes) {
    const key = `${c.entity_id}|${c.schedule}`;
    let group = groups.find((g) => g.key === key);
    if (!group) groups.push(group = { key, climate: c.entity_id, schedule: c.schedule, rows: [] });
    const slot = `${c.start}|${c.preset}|${c.hvac_mode}|${c.change}`;
    let row = group.rows.find((r) => r.slot === slot);
    if (!row) group.rows.push(row = { slot, ...c, days: [] });
    row.days.push(c.day);
  }
  const preset = (id) => presetOf(src.presets(), id, loc).name;
  const line = (r) => {
    const before = [r.preset ? preset(r.preset) : null, r.hvac_mode ? modeName(loc, r.hvac_mode) : null].filter(Boolean).join(', ');
    const after = r.change === 'removed' ? loc.t('hvacSlotRemoved') : preset(r.preset);
    return `${loc.daysLabel(r.days)} · ${loc.time(toMin(r.start))} · ${before} → ${after}`;
  };
  return `<ul class="hvac-changes">${groups.map((g) => `<li><strong>${esc(thermostatName(hass, g.climate))}</strong> · ${esc(src.scheduleName(g.schedule))}
      <ul>${g.rows.sort((a, b) => toMin(a.start) - toMin(b.start)).map((r) => `<li>${esc(line(r))}</li>`).join('')}</ul></li>`).join('')}</ul>`;
}

// The question, in the settings dialog: the slots, then two buttons a finger
// can reach
const HVAC_ASK_STYLE = `
  .hvac-ask { margin:8px 0; padding:12px; border:1px solid var(--warning-color, #ffa600); border-radius:12px; }
  .hvac-ask-title { margin:0 0 4px; font-weight:500; }
  .hvac-changes { margin:0; padding-left:18px; font-size:14px; line-height:1.5; max-height:40vh; overflow:auto; }
  .hvac-changes ul { margin:0 0 6px; padding-left:16px; }
  .hvac-ask-btns { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px; margin-top:8px; }
  .hvac-ask .btn { min-height:40px; padding:0 16px; border:1px solid var(--divider-color); border-radius:20px;
    background:transparent; color:var(--primary-color); font:inherit; font-weight:500; cursor:pointer; }
  .hvac-ask .btn.primary { border-color:var(--primary-color); background:var(--primary-color); color:var(--text-primary-color, #fff); }
  .hvac-ask .btn:disabled { opacity:.5; cursor:default; }
`;

// The question before the control is lost, or the error of the last change
function hvacAskHtml(host, src) {
  const t = makeLocale(host._hass).t;
  const error = host._hvacError ? `<div class="error" role="alert">${esc(host._hvacError)}</div>` : '';
  if (!host._hvacAsk) return error;
  return `<div class="hvac-ask" role="group" aria-label="${esc(t('hvacControlTitle'))}">
      <p class="hvac-ask-title">${esc(t('hvacControlAsk'))}</p>${hvacChangesHtml(host._hass, src, host._hvacAsk.changes)}
      <div class="hvac-ask-btns"><button class="btn" data-hvac-cancel${host._hvacBusy ? ' disabled' : ''}>${esc(t('cancel'))}</button>
      <button class="btn primary" data-hvac-confirm${host._hvacBusy ? ' disabled' : ''}>${esc(t('hvacControlConfirm'))}</button></div></div>${error}`;
}

// A choice made (`climate` null: the house). The integration says first which slots would
// change: none, the choice is saved at once; some, the user is asked (hvacAskHtml)
async function chooseHvacControl(host, value, climate) {
  const src = dataSource(host._hass);
  host._hvacError = null;
  host._hvacAsk = null;
  host._hvacBusy = true;
  host._update();
  try {
    const preview = await src.setHvacModeControl(value, climate, true);
    // The dialog opened meanwhile for another thermostat, or for the house: the answer is not its
    if ((host._climate || null) !== climate) return;
    const changes = (preview && preview.changes) || [];
    if (changes.length) host._hvacAsk = { value, climate, changes };
    else await src.setHvacModeControl(value, climate);
  } catch (err) {
    if ((host._climate || null) !== climate) return;
    host._hvacError = errorText(makeLocale(host._hass).t, err);
  }
  host._hvacBusy = false;
  host._update();
}

// The question answered: the weeks are converted (confirmed), or nothing changes (cancelled)
async function answerHvacControl(host, confirmed) {
  const ask = host._hvacAsk;
  if (!ask || host._hvacBusy) return;
  if (!confirmed) {
    host._hvacAsk = null;
    host._update();
    return;
  }
  host._hvacBusy = true;
  host._update();
  try {
    await dataSource(host._hass).setHvacModeControl(ask.value, ask.climate);
    host._hvacAsk = null;
  } catch (err) {
    host._hvacError = errorText(makeLocale(host._hass).t, err);
  }
  host._hvacBusy = false;
  host._update();
}

// The choice shown: the one asked about, else the setting
const hvacChoiceOf = (host, setting) => (host._hvacAsk ? host._hvacAsk.value : setting);

// Opens the settings dialog on top of the current view. In Home Assistant, its dialog manager
// (`show-dialog`) puts the dialog on top of the dialogs already open, the more-info dialog for
// example, and gives it a history entry: Back closes it, and only it. Without Home Assistant's
// frontend, the dialog opens by itself and takes its own history entry.
// `section`: 'access' or 'hvac' scrolls the dialog to that section. `climate`: the dialog holds
// that thermostat's own setting only (#159)
function openSettings(from, hass, section = null, climate = null) {
  seenNewSetting(hass);
  // From the more-info block: leaving for a page closes the more-info dialog too
  const moreInfo = from.localName === 'chauffage-moreinfo';
  if (document.querySelector('home-assistant')) {
    from.dispatchEvent(new CustomEvent('show-dialog', {
      bubbles: true,
      composed: true,
      detail: { dialogTag: SETTINGS_DIALOG, dialogImport: () => Promise.resolve(), dialogParams: { moreInfo, section, climate } },
    }));
    return;
  }
  const dialog = document.querySelector(SETTINGS_DIALOG) || document.body.appendChild(document.createElement(SETTINGS_DIALOG));
  dialog.hass = hass;
  dialog.showDialog({ history: true, moreInfo, section, climate });
}

// An event from inside the settings dialog: not a press outside a popover, nor its Escape
const fromSettings = (e) => e.composedPath().some((n) => n.localName === SETTINGS_DIALOG);

const SETTINGS_CSS = `
  :host { color:var(--primary-text-color); }
  /* The browser's dialog, when Home Assistant's is not there: as Home Assistant draws its own */
  dialog.frame { box-sizing:border-box; width:min(560px, calc(100vw - 32px)); max-height:calc(100vh - 64px);
    padding:0; border:0; border-radius:var(--ha-dialog-border-radius, 24px); overflow:auto;
    background:var(--ha-dialog-surface-background, var(--card-background-color, #fff)); color:var(--primary-text-color);
    box-shadow:var(--dialog-box-shadow, 0 8px 32px rgba(0,0,0,.3)); font-family:var(--ha-font-family-body, inherit); }
  dialog.frame::backdrop { background:var(--mdc-dialog-scrim-color, rgba(0,0,0,.32)); }
  /* A phone: the whole screen, as Home Assistant's dialogs */
  @media (max-width:450px) { dialog.frame { width:100vw; max-width:100vw; height:100%; max-height:100%; border-radius:0; } }
  .head { display:flex; align-items:center; gap:8px; padding:12px 8px 4px 24px; }
  dialog .head { position:sticky; top:0; z-index:1; background:inherit; }
  .head .title { flex:1; margin:0; font-size:22px; font-weight:400; line-height:1.3; }
  .close { flex:none; display:inline-flex; align-items:center; justify-content:center; width:48px; height:48px;
    border:0; border-radius:50%; background:transparent; color:inherit; cursor:pointer; }
  .close svg { width:24px; height:24px; fill:currentColor; }
  .close:hover { background:var(--secondary-background-color); }
  dialog .body { padding:0 24px 24px; }
  /* Big targets for a finger, nothing wider than a phone */
  .override-settings h3 { margin:12px 0 4px; font-size:16px; font-weight:500; }
  .override-settings p { margin:4px 0 8px; line-height:1.5; }
  .override-settings .note { font-size:13px; color:var(--secondary-text-color); }
  .override-settings .saved { color:var(--success-color, #43a047); font-size:14px; }
  .duration-row { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; margin:8px 0 4px; }
  .duration-row label { font-weight:500; }
  .error { padding:6px 0; color:var(--error-color, #db4437); }
  /* The other options: a link a finger can reach, under a divider */
  .foot { margin-top:16px; padding-top:8px; border-top:1px solid var(--divider-color); }
  .foot a { display:inline-flex; align-items:center; min-height:44px; color:var(--primary-color); font-weight:500; text-decoration:none; }
  .foot a:hover { text-decoration:underline; }
  .choices { display:flex; flex-direction:column; gap:8px; margin:8px 0; }
  .choice { display:flex; align-items:center; gap:12px; padding:10px 12px; min-height:44px; box-sizing:border-box;
    border:1px solid var(--ha-card-border-color, var(--divider-color)); border-radius:var(--ha-card-border-radius, 12px);
    cursor:pointer; }
  /* The choice made: a 2 px border, as Home Assistant's own boxes to choose from */
  .choice:has(input:checked) { border-color:var(--primary-color); box-shadow:inset 0 0 0 1px var(--primary-color); }
  .choice input { flex:0 0 auto; width:20px; height:20px; margin:0; accent-color:var(--primary-color); }
  .choice-label { min-width:0; }
  /* The access level: a name, what it adds, and the warning of Set up, always shown */
  .choice-name, .choice-text, .choice .warning { display:block; }
  .choice-text { font-size:13px; line-height:1.4; color:var(--secondary-text-color); }
  .choice .warning { font-size:13px; line-height:1.4; color:var(--warning-color, #ffa600); }
  .access-settings { margin-top:16px; }
  .access-settings h3 { margin:12px 0 4px; font-size:16px; font-weight:500; }
  .access-settings p { margin:4px 0 8px; line-height:1.5; }
  .access-settings .note { font-size:13px; color:var(--secondary-text-color); }
  .section-head { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 12px; }
  .access-settings .saved { color:var(--success-color, #43a047); font-size:14px; }
  .off-end-title { margin:14px 0 4px; font-size:14px; font-weight:500; }
  .hvac-settings + .override-settings { margin-top:16px; }
  .hvac-settings h3 { margin:12px 0 4px; font-size:16px; font-weight:500; }
  .hvac-settings .note { margin:4px 0 8px; font-size:13px; line-height:1.4; color:var(--secondary-text-color); }
  ${HVAC_ASK_STYLE}
  /* The duration: a stepped field, the same as the end of an override */
  .duration-field { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; }
  input.time { ${FIELD_BOX} }
  ${TIME_FIELD_STYLE}
`;

class ChauffageSettingsDialog extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    linksByKeyboard(this.shadowRoot);
    this._open = false;
    // The duration of a change by hand: a stepped field, as the cards' time fields
    listenTimeFields(this, (el) => this._durationDone(el));
    // The settings: sent at once, as Home Assistant's own settings
    this.shadowRoot.addEventListener('change', (e) => {
      if (e.target.matches('[data-override-end]')) this._setSettings({ manual_override_end: e.target.value });
      if (e.target.matches('[data-off-override-end]')) this._setSettings({ off_override_end: e.target.value });
      if (e.target.matches('[data-access-level]')) this._setSettings({ access_level: e.target.value });
      if (e.target.matches('[data-hvac-control]')) {
        chooseHvacControl(this, { house: null, on: true, off: false }[e.target.value], this._climate);
      }
    });
    // Its ✕, and a tap outside the browser's dialog (on its backdrop: the dialog element itself)
    this.shadowRoot.addEventListener('click', (e) => {
      const answer = e.target.closest('[data-hvac-confirm], [data-hvac-cancel]');
      if (answer) {
        answerHvacControl(this, 'hvacConfirm' in answer.dataset);
        return;
      }
      const other = e.target.closest('[data-other-options]');
      if (other) {
        e.preventDefault();
        this._leaveTo(other.getAttribute('href'));
        return;
      }
      if (e.target.closest('[data-close]') || (e.target === this._frame && e.target.localName === 'dialog')) this.closeDialog();
    });
    // Its own history entry (without Home Assistant's dialog manager): Back closes it
    this._onPop = () => {
      this._popped = true;
      this.closeDialog();
    };
    // Escape, in Material's ha-dialog (Home Assistant 2025.1): this dialog only (_build)
    this._onEscape = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      this.closeDialog();
    };
  }

  // Given by Home Assistant's dialog manager, and kept up to date
  set hass(hass) {
    this._hass = hass;
    if (this._open) this._update();
  }

  get hass() {
    return this._hass;
  }

  get _loc() {
    return makeLocale(this._hass);
  }

  get _t() {
    return makeLocale(this._hass).t;
  }

  // Home Assistant's dialog manager calls it; { history: true } when the dialog opens by itself
  showDialog(params = {}) {
    if (this._open) return;
    this._cancelLeave(); // opened again before a page left for: that page stays closed
    this._open = true;
    this._ownHistory = !!(params && params.history);
    this._moreInfo = !!(params && params.moreInfo); // opened from the more-info block
    this._popped = false;
    // Opened from a notice: scrolled to its section, once filled (_update)
    this._scrollTo = { access: '.access-settings', hvac: '.hvac-settings' }[params && params.section] || null;
    // One thermostat's own setting (#159), else the house's settings. A question left unanswered
    // is dropped
    this._climate = (params && params.climate) || null;
    this._hvacAsk = null;
    this._hvacError = null;
    this._hvacBusy = false;
    seenNewSetting(this._hass);
    this._unlisten = INTEGRATION.listen(() => this._update());
    this._build();
    this._update(); // Home Assistant may put the dialog on the page later: then connectedCallback
    if (this._ownHistory) {
      window.history.pushState({ [SETTINGS_DIALOG]: true }, '');
      window.addEventListener('popstate', this._onPop);
    }
  }

  // Home Assistant's dialog manager calls it on Back; the ✕, Escape and a tap outside too
  closeDialog() {
    const frame = this._frame;
    if (frame && frame.localName === 'ha-dialog') frame.open = false; // hidden, then `closed`
    else if (frame && typeof frame.close === 'function') frame.close();
    else if (frame) frame.removeAttribute('open');
    this._closed();
    return true;
  }

  // Closed, once: Home Assistant is told (dialog-closed), and takes back its history entry. The
  // dialog's own entry is taken back here, unless Back closed it.
  _closed() {
    if (!this._open) return;
    this._open = false;
    window.removeEventListener('keydown', this._onEscape, true);
    if (this._unlisten) this._unlisten();
    this._unlisten = null;
    if (this._ownHistory) {
      window.removeEventListener('popstate', this._onPop);
      if (!this._popped && window.history.state && window.history.state[SETTINGS_DIALOG]) window.history.back();
    }
    this.dispatchEvent(new CustomEvent('dialog-closed', { bubbles: true, composed: true, detail: { dialog: SETTINGS_DIALOG } }));
  }

  // Home Assistant's own dialog when the page has it, else the browser's. Home Assistant's dialog
  // changed: Material's until 2025 (a `heading`, our ✕), then Web Awesome's (a `headerTitle`, its
  // own ✕). Both are `open`, and say `closed` once hidden.
  _build() {
    const t = this._t;
    // A thermostat's settings: its name, and its setting alone
    const title = this._climate ? thermostatName(this._hass, this._climate) : t('settingsTitle');
    const close = `<button class="close" data-close title="${esc(t('close'))}" aria-label="${esc(t('close'))}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MDI.close}"></path></svg></button>`;
    const hvac = `<section class="hvac-settings"><h3>${esc(t('hvacControlTitle'))}</h3>
        <div data-fill="hvac"></div><p class="note">${esc(t('hvacControlHelp'))}</p><div data-fill="hvac-ask"></div></section>`;
    // The control of the HVAC mode first (the owner's decision, #159). The duration's field stays
    // across updates: only the parts under it are filled again
    const body = this._climate ? `<div class="body">${hvac}</div>` : `<div class="body">${hvac}<section class="override-settings"><h3>${esc(t('overridesTitle'))}</h3>
        <p class="intro">${esc(t('overrideEndIntro'))}</p>
        <div class="duration-row"><div class="duration-field"></div><span data-fill="settings-saved"></span></div>
        <div data-fill="settings"></div></section>
        ${this._accessHtml()}${this._footHtml()}</div>`;
    this.shadowRoot.innerHTML = `<style>${SETTINGS_CSS}</style>`;
    const HaDialog = customElements.get('ha-dialog');
    let frame;
    if (HaDialog) {
      frame = document.createElement('ha-dialog');
      if ('headerTitle' in HaDialog.prototype) {
        frame.headerTitle = title;
      } else {
        frame.heading = title; // Material's dialog shows its heading slot only with a heading
        frame.hideActions = true; // no buttons at its foot: no empty band there
        frame.insertAdjacentHTML('beforeend', `<div slot="heading" class="head"><h2 class="title">${esc(title)}</h2>${close}</div>`);
        // Every Material dialog open closes on an Escape pressed anywhere: the more-info dialog
        // under this one too. Escape is caught first, and closes this dialog only
        window.addEventListener('keydown', this._onEscape, true);
      }
      frame.insertAdjacentHTML('beforeend', body);
      // Closed by its own ✕, Escape or a tap outside: the newer dialog stays `open` until told. A
      // late `closed` of a former frame (closed, then opened again during its animation) is not ours
      frame.addEventListener('closed', (e) => {
        if (e.target !== frame || frame !== this._frame) return;
        this._closed();
        if (frame.open) frame.open = false;
      });
    } else {
      frame = document.createElement('dialog');
      frame.setAttribute('aria-labelledby', 'settings-title');
      frame.innerHTML = `<div class="head"><h2 class="title" id="settings-title">${esc(title)}</h2>${close}</div>${body}`;
      // Escape: closed as by its ✕
      frame.addEventListener('cancel', (e) => {
        e.preventDefault();
        this.closeDialog();
      });
      frame.addEventListener('close', () => this._closed());
    }
    frame.classList.add('frame');
    this.shadowRoot.appendChild(frame);
    this._frame = frame;
    if (HaDialog) frame.open = true;
    else if (typeof frame.showModal === 'function') frame.showModal();
    else frame.setAttribute('open', '');
  }

  // The section *Access level* (#99): what users who are not admins may change. Admins only: a
  // user with Set up who chose it would give every user everything
  _accessHtml() {
    if (!isAdmin(this._hass)) return '';
    const t = this._t;
    return `<section class="access-settings"><div class="section-head"><h3>${esc(t('accessTitle'))}</h3><span data-fill="access-saved"></span></div>
        <p class="intro">${esc(t('accessIntro'))}</p>
        <div data-fill="access"></div><div data-fill="access-note"></div><div data-fill="access-error"></div></section>`;
  }

  // The three access levels, each with what it adds; Set up warns that its changes reach every
  // room. Drawn once, then updated in place, as the ends of an override
  _fillAccess(src, busy) {
    const host = this.shadowRoot.querySelector('[data-fill="access"]');
    if (!host) return;
    const t = this._t;
    const current = (this._settingsPending && this._settingsPending.access_level) || src.accessLevel();
    const levels = [['use', 'accessUse', 'accessUseText'], ['plan', 'accessPlan', 'accessPlanText'], ['set_up', 'accessSetUp', 'accessSetUpText']];
    setHtml(host, `<div class="choices" role="radiogroup" aria-label="${esc(t('accessTitle'))}">${levels.map(([value, label, text]) => `<label class="choice">
        <input type="radio" name="access-level" value="${value}" data-access-level>
        <span class="choice-label"><span class="choice-name">${esc(t(label))}</span>
          <span class="choice-text">${esc(t(text))}</span>
          ${value === 'set_up' ? `<span class="warning">${esc(t('accessSetUpWarning'))}</span>` : ''}</span>
      </label>`).join('')}</div>`);
    for (const input of host.querySelectorAll('input')) {
      input.checked = input.value === current;
      input.disabled = !!busy.access_level;
    }
    // Set up opens the panel to every user: each one can hide it from the sidebar
    setHtml(this.shadowRoot.querySelector('[data-fill="access-note"]'), current === 'set_up'
      ? `<p class="note sidebar-note">${esc(t('accessSidebarNote'))}</p>` : '');
    setHtml(this.shadowRoot.querySelector('[data-fill="access-saved"]'), this._settingsSaved && this._savedKey === 'access_level' && !this._settingsError
      ? `<span class="saved" role="status">${esc(t('saved'))}</span>` : '');
    setHtml(this.shadowRoot.querySelector('[data-fill="access-error"]'), this._settingsError && this._settingsErrorAt === 'access'
      ? `<div class="error">${esc(this._settingsError)}</div>` : '');
  }

  // The section *Control the HVAC mode* (#159): on or off for the house; as the house, on or off
  // for a thermostat. Drawn once, then updated in place, as the ends of an override
  _fillHvac(src) {
    const host = this.shadowRoot.querySelector('[data-fill="hvac"]');
    if (!host) return;
    const t = this._t;
    const climate = this._climate;
    const choices = climate
      ? [['house', t('hvacControlHouse', { value: t(src.hvacModeControl() ? 'hvacControlHouseOn' : 'hvacControlHouseOff') })],
        ['on', t('hvacControlThermostatOn')], ['off', t('hvacControlOff')]]
      : [['on', t('hvacControlOn')], ['off', t('hvacControlOff')]];
    setHtml(host, `<div class="choices" role="radiogroup" aria-label="${esc(t('hvacControlTitle'))}">${choices.map(([value, label]) => `<label class="choice">
        <input type="radio" name="hvac-control" value="${value}" data-hvac-control><span class="choice-label">${esc(label)}</span></label>`).join('')}</div>`);
    const setting = hvacChoiceOf(this, climate ? src.ownHvacModeControl(climate) : src.hvacModeControl());
    const current = setting === null ? 'house' : setting ? 'on' : 'off';
    for (const input of host.querySelectorAll('input')) {
      input.checked = input.value === current;
      input.disabled = !src.editable || !!this._hvacBusy || !!this._hvacAsk;
    }
    setHtml(this.shadowRoot.querySelector('[data-fill="hvac-ask"]'), hvacAskHtml(this, src));
  }

  // The foot: the other options of the integration (the options flow), on its page in Home
  // Assistant, where *Configure* opens them. Admins only, as that page.
  _footHtml() {
    if (!isAdmin(this._hass)) return '';
    const t = this._t;
    return `<div class="foot"><a href="${INTEGRATION_PAGE}" data-other-options>${esc(t('otherOptions'))}</a></div>`;
  }

  // Leaving for a page: the dialog closes first, and the history entry it had is taken back (Home
  // Assistant goes back for it). The page opens once that is done, else going back would undo it.
  // The more-info dialog under it closes too (leaveMoreInfo). Back then returns to the view.
  // Opened again or removed before then: the page is not opened (_cancelLeave).
  _leaveTo(path) {
    this._cancelLeave();
    this.closeDialog();
    const gone = () => {
      const state = window.history.state;
      return !(state && (state.dialog === SETTINGS_DIALOG || state[SETTINGS_DIALOG]));
    };
    let stopMoreInfo = null;
    const stopBack = afterHistoryBack(gone, () => {
      if (this._moreInfo) stopMoreInfo = leaveMoreInfo(this, () => navigate(path));
      else navigate(path);
    });
    this._stopLeave = () => {
      stopBack();
      if (stopMoreInfo) stopMoreInfo();
    };
  }

  // A page left for and not opened yet stays closed
  _cancelLeave() {
    if (this._stopLeave) this._stopLeave();
    this._stopLeave = null;
  }

  // Home Assistant opens the dialog, then puts it on the page the first time: filled then
  connectedCallback() {
    this._update();
  }

  disconnectedCallback() {
    this._cancelLeave();
    clearTimeout(this._savedTimer);
  }

  // Not once off the page: its former Home Assistant would subscribe again (dataSource)
  _update() {
    if (!this._open || !this._hass || !this.isConnected) return;
    const src = dataSource(this._hass);
    const settings = this.shadowRoot.querySelector('[data-fill="settings"]');
    if (settings) this._fillSettings(settings, src);
    this._fillAccess(src, this._settingsBusy || {});
    this._fillHvac(src);
    // Scrolled once its content is drawn: earlier, the sections above it are not their height yet
    const section = this._scrollTo && this.shadowRoot.querySelector(this._scrollTo);
    this._scrollTo = null;
    if (section && typeof section.scrollIntoView === 'function') requestAnimationFrame(() => section.scrollIntoView({ block: 'start' }));
  }

  // A field typed in is drawn again once left (timeFieldDone)
  _render() {
    this._update();
  }

  // The section *Overrides* (#83). The duration first, then the three ends of an override, each
  // labelled with the user's own duration. Labels only: docs/overrides.md explains them (decisions.md)
  _fillSettings(settings, src) {
    const loc = this._loc;
    const t = loc.t;
    // A setting just sent shows at once, until the integration gives it back
    const pending = this._settingsPending || {};
    const given = { override_duration: src.overrideDuration(), manual_override_end: src.manualOverrideEnd(),
      off_override_end: src.offOverrideEnd(), access_level: src.accessLevel() };
    if (Object.entries(pending).every(([key, value]) => given[key] === value)) {
      this._settingsPending = null;
    }
    const minutes = (this._settingsPending && pending.override_duration) || src.overrideDuration();
    const duration = roundDurationText(minutes, loc);
    const current = (this._settingsPending && pending.manual_override_end) || src.manualOverrideEnd();
    // A control waits for the answer to its own setting only
    const busy = this._settingsBusy || {};
    const field = this.shadowRoot.querySelector('.override-settings .duration-field');
    if (field) this._fillDuration(field, minutes, !src.editable || !!busy.override_duration, loc);
    const saved = this.shadowRoot.querySelector('[data-fill="settings-saved"]');
    if (saved) {
      setHtml(saved, this._settingsError && this._settingsErrorAt === 'duration'
        ? `<span class="error" role="alert">${esc(this._settingsError)}</span>`
        : this._settingsSaved && this._savedKey !== 'access_level' ? `<span class="saved" role="status">${esc(t('saved'))}</span>` : '');
    }
    // The choices are drawn once, then updated in place: a click on a choice lands, even when the
    // press on it has just left the duration field and sent the duration
    const choices = [
      ['duration', 'overrideEndDuration'],
      ['next_slot_within_duration', 'overrideEndWithin'],
      ['next_slot', 'overrideEndNextSlot'],
    ];
    // The same choices for a thermostat turned off by hand (#91): until the next slot by default
    // In the same order as the choices above
    const offChoices = [
      ['duration', 'offEndDuration'],
      ['next_slot_within_duration', 'overrideEndWithin'],
      ['next_slot', 'offEndNextSlot'],
    ];
    const offCurrent = (this._settingsPending && pending.off_override_end) || src.offOverrideEnd();
    const group = (list, name, attr, label, cls) => `<div class="choices ${cls}" role="radiogroup" aria-label="${esc(label)}">${list.map(([value]) => `<label class="choice">
        <input type="radio" name="${name}" value="${value}" ${attr}>
        <span class="choice-label"></span>
      </label>`).join('')}</div>`;
    setHtml(settings, `${group(choices, 'override-end', 'data-override-end', t('overrideEndTitle'), 'end-choices')}
        <h4 class="off-end-title">${esc(t('offEndTitle'))}</h4>
        <p class="note off-end-help">${esc(t('offEndHelp'))}</p>
        ${group(offChoices, 'off-override-end', 'data-off-override-end', t('offEndTitle'), 'off-end-choices')}
        <p class="note slot-note">${esc(t('overrideNextSlotMeans'))}</p>
        <div data-fill="settings-end-error"></div>`);
    const fill = (list, cls, chosen, disabled) => list.forEach(([value, label], i) => {
      const choice = settings.querySelectorAll(`.${cls} .choice`)[i];
      const input = choice.querySelector('input');
      input.checked = value === chosen;
      input.disabled = disabled;
      choice.querySelector('.choice-label').textContent = t(label, { duration });
    });
    fill(choices, 'end-choices', current, !src.editable || !!busy.manual_override_end);
    fill(offChoices, 'off-end-choices', offCurrent, !src.editable || !!busy.off_override_end);
    setHtml(settings.querySelector('[data-fill="settings-end-error"]'), this._settingsError && this._settingsErrorAt === 'end'
      ? `<div class="error">${esc(this._settingsError)}</div>` : '');
  }

  // The duration of a change by hand: a stepped field, the same as the end of an override, in hours
  // and minutes ("2 h 45"), from 15 minutes to 24 hours, moved by 15 minutes by its arrows. Sent once
  // left, on Enter, or at once by its small arrows; a duration out of range is refused here.
  _fillDuration(field, minutes, disabled, loc) {
    setHtml(field, `<label for="override-duration">${esc(loc.t('overrideDurationTitle'))}</label>
      ${durationField('id="override-duration" data-override-duration', minutes, loc,
        { step: OVERRIDE_DURATION_STEP, min: OVERRIDE_DURATION_MIN, max: OVERRIDE_DURATION_MAX, disabled })}`);
  }

  // The duration field left, on Enter or moved by its arrows
  _durationDone(el) {
    timeFieldDone(this, el, (minutes) => this._setSettings({ override_duration: minutes }), () => {
      const loc = this._loc;
      this._settingsError = loc.t('overrideDurationInvalid', { min: roundDurationText(OVERRIDE_DURATION_MIN, loc), max: roundDurationText(OVERRIDE_DURATION_MAX, loc) });
      this._settingsErrorAt = 'duration';
      this._settingsSaved = false;
      this._update();
    });
  }

  // A setting sent at once: its control waits for the answer, then says it is saved. The settings
  // are sent one after the other: a choice clicked while the duration is sent waits for it.
  _setSettings(settings) {
    const [key] = Object.keys(settings);
    this._settingsError = null;
    this._settingsSaved = false;
    this._settingsBusy = { ...this._settingsBusy, [key]: ((this._settingsBusy || {})[key] || 0) + 1 };
    this._settingsPending = { ...this._settingsPending, ...settings };
    this._update();
    this._settingsSent = (this._settingsSent || Promise.resolve()).then(() => this._sendSettings(settings, key));
    return this._settingsSent;
  }

  async _sendSettings(settings, key) {
    try {
      await dataSource(this._hass).setSettings(settings);
      this._settingsSaved = true;
      this._savedKey = key;
      clearTimeout(this._savedTimer);
      this._savedTimer = setTimeout(() => { this._settingsSaved = false; this._update(); }, 3000);
    } catch (err) {
      this._settingsError = errorText(this._t, err);
      this._settingsErrorAt = { override_duration: 'duration', access_level: 'access' }[key] || 'end';
      if (this._settingsPending) delete this._settingsPending[key];
    }
    this._settingsBusy = { ...this._settingsBusy, [key]: this._settingsBusy[key] - 1 };
    this._update();
  }
}

// =====================================================================
//  The Chauffage panel (frontend.py): where an admin, or a user with Set up, configures Chauffage. Lists, then sheets,
//  as Home Assistant's settings:
//  - a list has the panel's tabs: the schedules (and the activation rules), the thermostats,
//    the presets;
//  - a sheet is about one schedule or one thermostat: a breadcrumb to its list, no tabs.
//    /chauffage/schedules/<id>          every thermostat's week in this schedule
//    /chauffage/thermostats/<climate>   this thermostat's week in every schedule, its presets
//  A thermostat is named by its climate entity id, the key of a scheduled thermostat.
//  The settings are a dialog, not a page: the ⚙ of the lists' toolbar opens it on top.
//  Dashboards keep the cards, for everyday use.
// =====================================================================
// Thermostats first: everything starts from a scheduled thermostat, and a new user starts there
const PANEL_TABS = [['thermostats', 'viewThermostats'], ['schedules', 'pageSchedules'], ['presets', 'viewPresets']];
// The next steps after the welcome: 'pending' once the first thermostats are scheduled from it,
// 'closed' once the user closed them (this browser)
const LS_NEXT_STEPS = 'chauffage-panel:next-steps';

// What a panel address shows: { list } or { sheet, id, list }, else { redirect } (and { settings }
// to open the settings dialog on top)
function panelRoute(path, src, hass) {
  const [page = '', id = null] = (path || '').split('/').filter(Boolean).map(decodeURIComponent);
  // The address of a thermostat before the pages (/chauffage/<climate>)
  if (page.includes('.')) return { redirect: `thermostats/${page}` };
  // The former Settings tab (#83): its links still open the settings, on top of the first tab
  if (page === 'settings') return { redirect: PANEL_TABS[0][0], settings: true };
  if (page === 'thermostats' && id) {
    const to = renamedTo(hass, src, id);
    return to ? { redirect: `thermostats/${to}` } : { sheet: 'thermostat', id, list: 'thermostats' };
  }
  if (page === 'schedules' && id) {
    // A schedule deleted from its sheet: back to the list
    if (src.ready && !src.schedules().includes(id)) return { redirect: 'schedules' };
    return { sheet: 'schedule', id, list: 'schedules' };
  }
  if (PANEL_TABS.some(([p]) => p === page)) return { list: page };
  // The rules live with the schedules; anything else opens the first tab
  return { redirect: page === 'rules' ? 'schedules' : PANEL_TABS[0][0] };
}

class ChauffagePanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    linksByKeyboard(this.shadowRoot);
    this._unlisten = null;
    this._key = null;
    this._cards = [];
    this._placements = undefined;
    // A thermostat's sheet: identical days on one row for every schedule, as chosen on this device
    this._groupDays = true;
    // …and the history of the measured temperature, as chosen on this device (as the cards)
    this._historyOn = false;
    try {
      this._groupDays = localStorage.getItem(LS_GROUP) !== '0';
      this._historyOn = localStorage.getItem(LS_HISTORY) === '1';
    } catch (e) { /* ignore */ }
    this._picked = new Set(); // the welcome: the thermostats ticked
    this.shadowRoot.addEventListener('click', (e) => this._onClick(e));
    this.shadowRoot.addEventListener('chauffage-dirty', () => this._fillSavebar());
    this.shadowRoot.addEventListener('change', (e) => {
      const box = e.target.closest('[data-pick]');
      if (!box) return;
      if (box.checked) this._picked.add(box.dataset.pick);
      else this._picked.delete(box.dataset.pick);
      this._update();
    });
    // Closing or reloading the browser's page with weeks not saved yet: the browser asks
    this._onUnload = (e) => {
      if (!this._dirtyWeeks().length) return;
      e.preventDefault();
      e.returnValue = '';
    };
    // Escape closes the panel's menus, as the card's menus
    this._onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (this._copyMenu) {
        this._copyMenu = null;
        this._update();
      }
      if (this._pageMenu) {
        this._pageMenu = false;
        this._fillPageMenu();
      }
    };
  }

  // Set by Home Assistant: hass, the panel (its title), the route (the page), narrow
  set hass(hass) {
    this._hass = hass;
    if (!this._unlisten && integrationAvailable(hass)) {
      INTEGRATION.connect(hass);
      this._unlisten = INTEGRATION.listen(() => this._update());
    }
    this._update();
  }

  set panel(panel) {
    this._panel = panel;
    this._update();
  }

  set route(route) {
    this._route = route;
    this._update();
  }

  set narrow(narrow) {
    this._narrow = narrow;
    this._update();
  }

  // Home Assistant may set the properties before it adds the panel to the page
  connectedCallback() {
    if (!this._unlisten && this._hass && integrationAvailable(this._hass)) {
      INTEGRATION.connect(this._hass);
      this._unlisten = INTEGRATION.listen(() => this._update());
    }
    document.addEventListener('keydown', this._onKey);
    window.addEventListener('beforeunload', this._onUnload);
    this._update();
  }

  disconnectedCallback() {
    if (this._unlisten) this._unlisten();
    this._unlisten = null;
    document.removeEventListener('keydown', this._onKey);
    window.removeEventListener('beforeunload', this._onUnload);
  }

  get _t() {
    return makeLocale(this._hass).t;
  }

  _reloadPage() {
    reloadPage();
  }

  _update() {
    const hass = this._hass;
    // Home Assistant sets the route after hass: no redirect before the address is known. A panel
    // no longer on the page (left, or an answer arriving late) draws nothing.
    if (!hass || !this._route || !this.isConnected) return;
    const src = dataSource(hass);
    // Under its tabs, the panel shows what the cards show while the data can't be used. Also when
    // the page loaded a former card first: the panel's cards would not work, so the panel asks to
    // reload the page. A second copy of the same version works: compared by version, not by class.
    const card = customElements.get('chauffage-programme-card');
    const notice = card && card.version !== VERSION ? NOTICE_RELOAD : sourceNotice(src);
    const route = panelRoute(this._route && this._route.path, src, hass);
    if (route.redirect) {
      window.history.replaceState(null, '', `/chauffage/${route.redirect}`);
      window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: true } }));
      // The settings open once for this address, after the redirect: their history entry comes
      // after it. Home Assistant gives the new route a moment later.
      // Not under a notice: without the integration's data, the dialog would show the defaults
      if (route.settings && this._settingsFor !== this._route && !notice) {
        this._settingsFor = this._route;
        openSettings(this, hass);
      }
      return;
    }
    // The page is built again when what it is made of changes; its live parts are filled each time
    // Not while weeks are not saved: rebuilding would drop them (built again once saved or discarded)
    const key = JSON.stringify([route, notice, src.schedules(), Object.keys(src.weeks()).sort()]);
    if (key !== this._key && !this._dirtyWeeks().length) {
      this._key = key;
      this._build(route, src, notice);
    }
    const menu = this.shadowRoot.querySelector('ha-menu-button');
    if (menu) {
      menu.hass = hass;
      menu.narrow = this._narrow;
    }
    if (this._notice) return;
    this._fill(route, src);
    if (route.sheet === 'thermostat') this._scrollToWeek();
    for (const card of this._cards) card.hass = hass;
  }

  // A thermostat's page reached for one week ("Edit its week", ?week=<schedule>): scrolled to that
  // week. Once: the address loses ?week, so a reload or going back stays put
  _scrollToWeek() {
    const week = new URLSearchParams(window.location.search).get('week');
    const heading = week && [...this.shadowRoot.querySelectorAll('h3[data-fill-schedule]')]
      .find((h) => h.dataset.fillSchedule === week);
    if (!heading) return;
    window.history.replaceState(window.history.state, '', window.location.pathname);
    heading.scrollIntoView({ block: 'start' });
    // The parts above it (the tile, the presets, the weeks) draw a moment later and push it down:
    // scrolled to it again while they do, until the user scrolls or 3 s have passed
    const content = this.shadowRoot.querySelector('.content');
    if (typeof ResizeObserver !== 'function' || !content) return;
    const follow = new ResizeObserver(() => heading.isConnected && heading.scrollIntoView({ block: 'start' }));
    const stop = () => {
      follow.disconnect();
      for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.removeEventListener(type, stop, true);
    };
    follow.observe(content);
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.addEventListener(type, stop, true);
    setTimeout(stop, 3000);
  }

  // Every scheduled thermostat, or every climate before the first one is scheduled
  _thermostats(src) {
    const scheduled = Object.keys(src.weeks());
    return scheduled.length ? scheduled : Object.keys(this._hass.states).filter((e) => e.startsWith('climate.'));
  }

  _build(route, src, notice) {
    const t = this._t;
    const title = panelName(this._panel);
    let head;
    if (route.sheet) {
      const list = PANEL_TABS.find(([page]) => page === route.list);
      head = `<div class="toolbar"><ha-menu-button></ha-menu-button>
          <nav class="title crumbs"><a href="/chauffage/${route.list}" data-navigate="/chauffage/${route.list}">${esc(t(list[1]))}</a>
            <span class="sep">›</span><span data-fill="crumb"></span></nav>
          ${src.editable && !notice && route.sheet === 'thermostat'
    // A thermostat's own settings (#159): a dialog, from a ⚙ as the house's settings
    ? `<button class="page-more" data-open-settings data-climate="${esc(route.id)}" title="${esc(t('pageSettings'))}" aria-label="${esc(t('pageSettings'))}"><ha-icon icon="mdi:cog"></ha-icon></button>` : ''}
          ${src.editable && !notice ? `<button class="page-more" data-page-menu title="${esc(t('moreActions'))}" aria-label="${esc(t('moreActions'))}">⋮</button>` : ''}
          <div data-fill="page-menu"></div>
        </div>`;
    } else {
      const tabs = PANEL_TABS.map(([page, label]) =>
        `<a href="/chauffage/${page}" class="tab${page === route.list ? ' on' : ''}" data-navigate="/chauffage/${page}">${esc(t(label))}</a>`).join('');
      // The settings: a dialog on top of the tab, from the ⚙ at the end of the toolbar (canSetUp:
      // the panel). Not under a notice, like the sheet's ⋮
      const cog = src.editable && !notice
        ? `<button class="page-more" data-open-settings title="${esc(t('settingsTitle'))}" aria-label="${esc(t('settingsTitle'))}"><ha-icon icon="mdi:cog"></ha-icon></button>`
        : '';
      head = `<div class="toolbar"><ha-menu-button></ha-menu-button><div class="title">${esc(title)}</div>${cog}</div>
        <nav class="tabs">${tabs}</nav>`;
    }
    this.shadowRoot.innerHTML = `<style>${PANEL_CSS}</style>${head}<div class="content"></div>`;
    this._cards = [];
    const content = this.shadowRoot.querySelector('.content');
    this._notice = notice;
    if (notice) {
      content.innerHTML = noticeHtml(notice, t);
      bindReload(content, () => this._reloadPage());
      return;
    }
    const html = (s) => content.insertAdjacentHTML('beforeend', s);
    this._weekCards = {}; // a thermostat's sheet: its card of each schedule
    const scheduled = Object.keys(src.weeks()).length;
    const card = (config, parent = content) => {
      const el = document.createElement('chauffage-programme-card');
      el._setPanelConfig({ thermostats: this._thermostats(src), panel: true, ...config });
      parent.appendChild(el);
      this._cards.push(el);
      return el;
    };
    if (route.sheet === 'schedule') {
      card({ schedule: route.id, schedule_tabs: 'one' });
    } else if (route.sheet === 'thermostat') {
      html('<div class="head"><div data-fill="thermostat"></div><div class="tile"></div></div>');
      this._tile(route.id, content.querySelector('.tile'));
      html('<div class="box sheet"></div>');
      const box = content.querySelector('.sheet');
      const part = (s) => box.insertAdjacentHTML('beforeend', s);
      // Its presets first: what each one means for this thermostat is the legend of its weeks
      part(`<h2>${esc(t('viewPresets'))}</h2>`);
      card({ thermostats: [route.id], view: 'presets', preset_definitions: false, flat: true }, box);
      // As on the card: the history shows each day, so grouping the days hides it
      const grouped = this._groupDays && !this._historyOn;
      part(`<div class="h2-row"><h2>${esc(t('weeksTitle'))}</h2>
        <button class="chip${grouped ? ' on' : ''}" data-group-days aria-pressed="${grouped}">${esc(t('groupDays'))}</button>
        <button class="chip${this._historyOn ? ' on' : ''}" data-history aria-pressed="${this._historyOn}" title="${esc(t('historyTitle'))}">${esc(t('history'))}</button></div>
        <div class="hint"><span class="mouse">${esc(t('hint'))}</span><span class="touch">${esc(t('hintTouch'))}</span></div>`);
      for (const id of src.schedules()) {
        part(`<h3 data-fill-schedule="${esc(id)}"></h3>`);
        // One week alone: no chips, tabs, hint, paused note, legend or save bar (the page has its own),
        // today marked in the active schedule only
        this._weekCards[id] = card({ thermostats: [route.id], schedule: id, week_only: true,
          group_days: this._groupDays, history: this._historyOn, flat: true }, box);
      }
      html('<div data-fill="savebar"></div>');
    } else if (route.list === 'thermostats' && !scheduled) {
      html('<div class="box welcome" data-fill="welcome"></div>'); // a new user: no empty page
    } else if (route.list === 'thermostats') {
      html('<div data-fill="next"></div>');
      card({ view: 'thermostats', flat: true }); // its list is a card of its own
    } else {
      // A user may create schedules or presets first: the page stays, and says where to start
      if (!scheduled) {
        html(`<div class="notice">${esc(t('noThermostatYet'))}
          <a href="/chauffage/thermostats" data-navigate="/chauffage/thermostats">${esc(t('scheduleThermostats'))}</a></div>`);
      }
      if (route.list === 'schedules') {
        html(`<h2>${esc(t('pageSchedules'))}</h2>`);
        card({ view: 'schedules', flat: true });
        html(`<h2>${esc(t('rulesHeading'))}</h2>`);
        card({ view: 'rules' });
      } else {
        card({ view: 'presets' });
      }
    }
  }

  // The live parts: the list of schedules, a thermostat's control, the schedules' headings
  _fill(route, src) {
    const t = this._t;
    const crumb = this.shadowRoot.querySelector('[data-fill="crumb"]');
    if (crumb) crumb.textContent = route.sheet === 'schedule' ? src.scheduleName(route.id) : this._name(route.id);
    const active = src.activeSchedule();
    this._fillSavebar();
    const sheet = this.shadowRoot.querySelector('[data-fill="thermostat"]');
    if (sheet) setHtml(sheet, this._controlHtml(route.id, src));
    const welcome = this.shadowRoot.querySelector('[data-fill="welcome"]');
    if (welcome) setHtml(welcome, this._welcomeHtml(src));
    const next = this.shadowRoot.querySelector('[data-fill="next"]');
    if (next) {
      let shown = false;
      let notice = false;
      let setting = false;
      try {
        shown = localStorage.getItem(LS_NEXT_STEPS) === 'pending';
        notice = localStorage.getItem(LS_NEW_OFF) !== 'seen';
        // Admins are told of the access level (#99), in place of the settings of overrides
        setting = localStorage.getItem(src.admin ? LS_NEW_ACCESS : LS_NEW_SETTING) !== 'seen';
      } catch (e) { /* ignore */ }
      setHtml(next, shown ? `<div class="box next-steps">
          <div class="next-head"><h2>${esc(t('nextTitle'))}</h2><button class="btn" data-close-next>${esc(t('nextClose'))}</button></div>
          <ul><li>${esc(t('nextWeeks'))}</li><li>${esc(t('nextCard'))}</li><li>${esc(this._nextOverrideText(src))}
            <div><button class="btn" data-open-settings>${esc(t('endsChoose'))}</button></div></li></ul></div>`
        // An existing user never sees the next steps: the new off behavior (#91) and the new
        // setting (#83, the access level for an admin, #99) are told once each
        // The new off notice names the setting that keeps a thermostat off (#159), and opens it
        : (notice ? `<div class="notice new-off"><span>${esc(t('newOffNotice', { setting: '\u0001' })).replace('\u0001', `<em>${esc(t('hvacControlTitle'))}</em>`)}
            <a href="${DOC_OFF_BY_HAND[makeLocale(this._hass).lang] || DOC_OFF_BY_HAND.en}" target="_blank" rel="noopener">${esc(t('readMore'))}</a></span>
            <div class="notice-btns">${src.editable ? `<button class="btn" data-open-settings="hvac">${esc(t('pageSettings'))}</button>` : ''}
            <button class="btn" data-close-notice>${esc(t('nextClose'))}</button></div></div>` : '')
          + (setting ? `<div class="notice new-setting"><span>${esc(t(src.admin ? 'newAccessNotice' : 'newSettingNotice'))}
            <a href="${panelPath('settings')}" data-open-settings${src.admin ? '="access"' : ''}>${esc(t('pageSettings'))}</a></span>
            <button class="btn" data-close-new-setting>${esc(t('nextClose'))}</button></div>` : ''));
    }
    // A week's heading: its schedule (a link to its sheet), and its ⋮ menu: to copy it to another
    // schedule, as the card's menus, and on an air conditioner that heats and cools, to set
    // every slot of the week to heat or to cool
    const reversible = route.sheet === 'thermostat' && slotModesOf(this._hass, route.id).length > 0 && src.plannable;
    for (const h of this.shadowRoot.querySelectorAll('[data-fill-schedule]')) {
      const id = h.dataset.fillSchedule;
      const others = src.schedules().filter((m) => m !== id);
      const all = (mode, key) => `<button class="mi" data-week-hvac="${mode}">${hvacIcon(mode)}<span>${esc(t(key))}</span></button>`;
      const items = [
        others.length ? `<div class="mh">${esc(t('copyTo'))}</div>${others.map((m) => `<button class="mi" data-copy-to="${esc(m)}"><span>${esc(src.scheduleName(m))}</span></button>`).join('')}` : '',
        reversible ? all('heat', 'weekAllHeat') + all('cool', 'weekAllCool') : '',
      ].filter(Boolean);
      const menu = this._copyMenu === id ? `<div class="menu copy-menu">${items.join('<div class="sep"></div>')}</div>` : '';
      const label = t(others.length ? 'copyTo' : 'weekMenu');
      const copy = items.length ? `<button class="btn icon${menu ? ' on' : ''}" data-copy-menu="${esc(id)}" title="${esc(label)}" aria-label="${esc(label)}">⋮</button>${menu}` : '';
      setHtml(h, `<span role="link" tabindex="0" data-navigate="${panelPath(`schedules/${esc(id)}`)}">${esc(src.scheduleName(id))}</span>${
        id === active ? ` <span class="badge on">${esc(t('panelActive'))}</span>` : ''}<span class="grow"></span>${copy}`);
    }
  }

  // The ⋮ menu of a thermostat's sheet, under the button of the toolbar
  _fillPageMenu() {
    const slot = this.shadowRoot.querySelector('[data-fill="page-menu"]');
    if (!slot) return;
    const route = panelRoute(this._route && this._route.path, dataSource(this._hass), this._hass);
    if (!this._pageMenu || route.sheet !== 'thermostat') { setHtml(slot, ''); return; }
    const t = this._t;
    const climate = route.id;
    setHtml(slot, `<div class="menu page-menu">${this._pageForget
      ? `<div class="mh">${esc(t('forgetText', { name: this._name(climate) }))}</div>
        <div class="menu-btns"><button class="btn danger" data-forget-confirm>${esc(t('forgetConfirm'))}</button>
        <button class="btn" data-forget-cancel>${esc(t('cancel'))}</button></div>`
      : `<button class="mi" data-more-info="${esc(climate)}">${esc(t('openThermostat'))}</button>
        <div class="sep"></div>
        <button class="mi danger" data-forget>${esc(t('forget'))}</button>`}</div>`);
  }

  // The weeks of a thermostat's sheet with edits not saved yet: [[schedule, its card]], in the
  // order of the schedules
  _dirtyWeeks() {
    return Object.entries(this._weekCards || {}).filter(([, card]) => card._dirty);
  }

  // A thermostat's sheet has one save bar for all its weeks: on a phone, a bar under a week further
  // up the page went unseen. It names the weeks not saved yet.
  _fillSavebar() {
    const slot = this.shadowRoot.querySelector('[data-fill="savebar"]');
    if (!slot) return;
    const t = this._t;
    const dirty = this._dirtyWeeks();
    if (!dirty.length) { setHtml(slot, ''); this._saveError = null; this._leave = null; return; }
    const names = dirty.map(([, card]) => card._scheduleName(card._schedule)).join(', ');
    if (this._leave) {
      setHtml(slot, `<div class="sheet-savebar leaving">
        <span class="dirty">${esc(t('leaveUnsaved', { schedules: names }))}</span>
        <span class="btns"><button class="btn" data-leave-stay>${esc(t('leaveStay'))}</button>
        <button class="btn" data-leave-discard>${esc(t('leaveDiscard'))}</button>
        <button class="btn primary" data-leave-save>${esc(t('leaveSave'))}</button></span>
      </div>`);
      return;
    }
    setHtml(slot, `<div class="sheet-savebar">
        <span class="dirty">${esc(t('unsavedWeeks', { schedules: names }))}</span>
        ${this._saveError ? `<span class="error">${esc(this._saveError)}</span>` : ''}
        <span class="btns"><button class="btn" data-sheet-cancel>${esc(t('cancel'))}</button>
        <button class="btn primary" data-sheet-save>${esc(t('save'))}</button></span>
      </div>`);
  }

  // Cancel: every week goes back as it was saved
  _discardSheet() {
    for (const card of this._dirtyWeeks().map(([, c]) => c)) {
      card._discard();
    }
    this._saveError = null;
    this._fillSavebar();
  }

  // Saves the weeks not saved yet in one call: each card sends its own schedule's week, against
  // the thermostat's revision. The integration keeps the weeks of the schedules not sent.
  async _saveSheet(climate) {
    const t = this._t;
    const src = dataSource(this._hass);
    for (const card of Object.values(this._weekCards)) card._settle(true);
    const dirty = this._dirtyWeeks();
    if (!dirty.length) return;
    const first = dirty[0][1];
    const weeks = { [climate]: Object.fromEntries(dirty.map(([id, card]) => [id, card._week(climate).map(serializeDay)])) };
    const revisions = src.perThermostat ? { [climate]: first._revisions[climate] ?? null } : null;
    try {
      const result = await src.saveWeeks(weeks, first._revision, revisions);
      for (const card of Object.values(this._weekCards)) {
        if (result && result.revisions) Object.assign(card._revisions, result.revisions);
        if (result && result.revision != null) card._revision = result.revision;
      }
      for (const [, card] of dirty) {
        card._loadedWeeks = card._serialized();
        card._dirty = false;
        card._msg = card._loc.t('saved');
        card._render();
      }
      this._saveError = null;
    } catch (err) {
      this._saveError = err && err.code === 'stale' ? t('stale') : errorText(t, err);
    }
    this._fillSavebar();
  }

  // A thermostat's sheet, first: whether Chauffage controls it, where it is shown, its devices
  _controlHtml(climate, src) {
    const t = this._t;
    const hass = this._hass;
    if (this._placements === undefined) {
      this._placements = null;
      placements(hass).then((p) => { this._placements = p; this._update(); });
    }
    const paused = src.paused(climate);
    const places = this._placements ? this._placements[climate] || [] : null;
    // While the dashboards are read, the line already holds its place: the page does not move
    // under a finger about to tap
    const shown = placesHtml(t, places);
    // Its devices, by their names: the thermostat's, then the scheduled thermostat's (Chauffage)
    const devices = thermostatDevices(hass, src, climate).map((id) => deviceNamedLinkHtml(hass, id)).filter(Boolean);
    return `<div class="about">
        <div class="shown">${shown}</div>
        ${devices.length ? `<div>${esc(t('panelDevices'))} ${devices.join(', ')}</div>` : ''}
      </div>
      <div class="control">
        <button class="btn${paused ? ' primary' : ''}" data-pause="${paused ? '0' : '1'}">${esc(t(paused ? 'resumeShort' : 'pauseShort'))}</button>
        ${paused ? `<span class="badge paused">${esc(t('paused'))}</span>` : ''}
      </div>
      ${this._error ? `<div class="error">${esc(this._error)}</div>` : ''}`;
  }

  // How long a setpoint changed by hand lasts, as the settings of overrides say (#83)
  _nextOverrideText(src) {
    const loc = makeLocale(this._hass);
    const duration = roundDurationText(src.overrideDuration(), loc);
    const key = { duration: 'nextOverrideDuration', next_slot: 'nextOverrideNextSlot' }[src.manualOverrideEnd()] || 'nextOverride';
    return loc.t(key, { duration });
  }

  // The Thermostats page of a new user, before the first thermostat: what Chauffage does, and
  // every climate of Home Assistant to tick (none at first: Chauffage controls it at once)
  _welcomeHtml(src) {
    const t = this._t;
    const climates = Object.keys(this._hass.states).filter((e) => e.startsWith('climate.'))
      .sort((a, b) => this._name(a).localeCompare(this._name(b)));
    // What Chauffage does, in a sentence: the next steps come once, after the first thermostat
    const head = `<h2>${esc(t('welcomeTitle'))}</h2><p>${esc(t('welcomeIntro'))}</p>`;
    if (!climates.length) {
      return `${head}<p class="none">${esc(t('welcomeNoClimate'))}</p>
        ${src.admin ? `<button class="btn primary" data-navigate="/config/integrations/dashboard">${esc(t('welcomeAddDevice'))}</button>` : ''}`;
    }
    const picked = climates.filter((c) => this._picked.has(c));
    const picks = climates.map((c) => `<label class="pick"><input type="checkbox" data-pick="${esc(c)}"${this._picked.has(c) ? ' checked' : ''}>
        <span class="pick-name">${esc(this._name(c))}<small>${esc(c)}</small></span></label>`).join('');
    const eco = src.presets().find((l) => l.id === 'eco') || src.presets()[0];
    const preset = eco ? eco.name || makeLocale(this._hass).preset(eco.id) : '';
    const label = picked.length === 0 ? t('welcomeStartNone')
      : picked.length === 1 ? t('welcomeStartOne') : t('welcomeStartMany', { count: picked.length });
    return `${head}<h3>${esc(t('welcomePick'))}</h3><div class="picks">${picks}</div>
      <p class="note">${esc(t('welcomeNote', { preset }))}</p>
      <button class="btn primary" data-start${picked.length ? '' : ' disabled'}>${esc(label)}</button>
      ${this._error ? `<div class="error">${esc(this._error)}</div>` : ''}`;
  }

  async _tile(climate, host) {
    const helpers = await cardHelpers();
    if (!helpers || !host.isConnected) return;
    const tile = helpers.createCardElement({ type: 'tile', entity: climate, state_content: ['current_temperature', 'hvac_action'] });
    tile.hass = this._hass;
    host.appendChild(tile);
    this._cards.push(tile);
  }

  _name(climate) {
    const state = this._hass.states[climate];
    return (state && state.attributes.friendly_name) || climate;
  }

  async _onClick(e) {
    // The page's menu open: a click elsewhere only closes it
    if (this._pageMenu && !e.target.closest('.page-menu, [data-page-menu]')) {
      this._pageMenu = false;
      this._fillPageMenu();
      if (!e.target.closest('[data-more-info]')) return;
    }
    // The menu to copy a week open: a click elsewhere only closes it
    if (this._copyMenu && !e.target.closest('.copy-menu, [data-copy-menu]')) {
      this._copyMenu = null;
      this._update();
      return;
    }
    const el = e.target.closest('[data-page-menu], [data-forget], [data-forget-confirm], [data-forget-cancel], [data-leave-stay], [data-leave-discard], [data-leave-save], [data-sheet-save], [data-sheet-cancel], [data-copy-menu], [data-copy-to], [data-week-hvac], [data-more-info], [data-navigate], [data-device], [data-pause], [data-group-days], [data-history], [data-start], [data-close-next], [data-close-notice], [data-close-new-setting], [data-open-settings]');
    if (!el || !this.shadowRoot.contains(el)) return;
    e.preventDefault();
    const ds = el.dataset;
    const src = dataSource(this._hass);
    const route = panelRoute(this._route && this._route.path, src, this._hass);
    this._error = null;
    try {
      // The page's ⋮: a schedule's sheet opens its card's menu (rename, delete); a thermostat's
      // sheet opens the thermostat, or forgets it after a confirmation
      if ('pageMenu' in ds) {
        if (route.sheet === 'schedule') return this._cards[0] && this._cards[0]._scheduleAction('schedule-menu', {}, el);
        this._pageMenu = !this._pageMenu;
        this._pageForget = false;
        return this._fillPageMenu();
      }
      if ('forget' in ds || 'forgetCancel' in ds) {
        this._pageForget = 'forget' in ds;
        return this._fillPageMenu();
      }
      if ('forgetConfirm' in ds) {
        this._pageMenu = false;
        this._fillPageMenu();
        await src.forget(route.id);
        return openPanel('thermostats');
      }
      if ('sheetSave' in ds) return this._saveSheet(route.id);
      if ('sheetCancel' in ds) return this._discardSheet();
      // Leaving the sheet with weeks not saved yet: the save bar asks first
      if ('leaveStay' in ds) {
        this._leave = null;
        return this._fillSavebar();
      }
      if ('leaveDiscard' in ds || 'leaveSave' in ds) {
        const leave = this._leave;
        this._leave = null;
        if ('leaveSave' in ds) await this._saveSheet(route.id);
        else this._discardSheet();
        if (!this._dirtyWeeks().length && leave) leave();
        return;
      }
      if ((ds.navigate || ds.device) && this._dirtyWeeks().length) {
        this._leave = () => (ds.navigate ? navigate(ds.navigate) : openDevice(ds.device));
        return this._fillSavebar();
      }
      if (ds.copyMenu) {
        this._copyMenu = this._copyMenu === ds.copyMenu ? null : ds.copyMenu;
        return this._update();
      }
      if (ds.weekHvac) {
        // Every slot of the week whose menu is open, to heat or to cool: its card asks to save it
        const card = this._weekCards && this._weekCards[this._copyMenu];
        this._copyMenu = null;
        if (card) card._setWeekHvac(route.id, ds.weekHvac);
        return this._update();
      }
      if (ds.copyTo) {
        // Its week in schedule A copied to schedule B lands in B's card, which asks to save B. A is
        // not touched, even with edits not saved yet (they are copied as shown)
        const from = this._weekCards && this._weekCards[this._copyMenu];
        const to = this._weekCards && this._weekCards[ds.copyTo];
        this._copyMenu = null;
        if (from && to) to._receiveWeek(route.id, from._week(route.id), from._scheduleName(from._schedule));
        return this._update();
      }
      // The settings, on top of the panel: the notice of the new setting is then told
      if ('openSettings' in ds) {
        openSettings(this, this._hass, ds.openSettings || null, ds.climate || null);
        return this._update();
      }
      if (ds.moreInfo) return openMoreInfo(this, ds.moreInfo);
      if (ds.navigate) return navigate(ds.navigate);
      if (ds.device) return openDevice(ds.device);
      if ('groupDays' in ds || 'history' in ds) {
        if ('history' in ds) {
          this._historyOn = !this._historyOn;
        } else {
          // As on the card: grouping the days hides the history, which shows each day
          this._groupDays = !(this._groupDays && !this._historyOn);
          this._historyOn = false;
        }
        try {
          localStorage.setItem(LS_GROUP, this._groupDays ? '1' : '0');
          localStorage.setItem(LS_HISTORY, this._historyOn ? '1' : '0');
        } catch (err) { /* ignore */ }
        // In place: the weeks keep their edits not saved yet
        const grouped = this._groupDays && !this._historyOn;
        for (const [chip, on] of [['[data-group-days]', grouped], ['[data-history]', this._historyOn]]) {
          const button = this.shadowRoot.querySelector(chip);
          button.classList.toggle('on', on);
          button.setAttribute('aria-pressed', String(on));
        }
        for (const card of Object.values(this._weekCards)) card._setWeekView(this._groupDays, this._historyOn);
        return this._update();
      }
      if ('closeNotice' in ds) {
        seenNewOff();
        return this._update();
      }
      if ('closeNewSetting' in ds) {
        seenNewSetting(this._hass);
        return this._update();
      }
      if ('closeNext' in ds) {
        try { localStorage.setItem(LS_NEXT_STEPS, 'closed'); } catch (err) { /* ignore */ }
        return this._update();
      }
      if ('start' in ds) {
        // Scheduled with no week of their own: the integration gives them the week of a new
        // schedule in each schedule, as a thermostat added to a card
        const climates = [...this._picked].sort();
        if (!climates.length) return undefined;
        try { localStorage.setItem(LS_NEXT_STEPS, 'pending'); } catch (err) { /* ignore */ }
        seenNewOff(); // a new user has nothing to upgrade from
        seenNewSetting(this._hass); // the next steps say it
        await src.saveWeeks(Object.fromEntries(climates.map((c) => [c, {}])), null,
          Object.fromEntries(climates.map((c) => [c, null])));
        this._picked.clear();
        return this._update();
      }
      if (ds.pause != null) return await src.setPaused(route.id, ds.pause === '1');
    } catch (err) {
      this._error = errorText(this._t, err);
      this._update();
    }
    return undefined;
  }
}

// Home Assistant's card helpers (its own cards, for example a tile). They exist once a dashboard
// was loaded: outside one, the panel loads the dashboards' code first, as custom panels do.
// Prototype: an internal of Home Assistant's frontend, null if it changes.
async function cardHelpers() {
  if (window.loadCardHelpers) return window.loadCardHelpers();
  try {
    await customElements.whenDefined('partial-panel-resolver');
    const resolver = document.createElement('partial-panel-resolver');
    resolver.hass = { panels: [{ url_path: 'tmp', component_name: 'lovelace' }] };
    resolver._updateRoutes();
    await resolver.routerOptions.routes.tmp.load();
    return window.loadCardHelpers ? window.loadCardHelpers() : null;
  } catch (e) {
    return null;
  }
}


const PANEL_CSS = `
  :host { display:block; min-height:100vh; background:var(--primary-background-color); color:var(--primary-text-color); }
  .toolbar { position:relative; display:flex; align-items:center; gap:8px; height:56px; padding:0 12px;
    background:var(--app-header-background-color, var(--primary-color)); color:var(--app-header-text-color, #fff); }
  .title { flex:1; font-size:20px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .tabs { display:flex; overflow-x:auto; scrollbar-width:none; padding:0 8px;
    background:var(--app-header-background-color, var(--primary-color)); }
  .tab { flex:0 0 auto; padding:12px 14px; color:var(--app-header-text-color, #fff); opacity:.75;
    text-decoration:none; font-size:14px; border-bottom:2px solid transparent; white-space:nowrap; }
  .tab.on { opacity:1; border-bottom-color:currentColor; font-weight:500; }
  .content { max-width:1100px; margin:0 auto; padding:8px 8px 24px; }
  .missing, .content > .loading { color:var(--secondary-text-color); padding:16px; }
  .missing .btn { margin-top:12px; }
  h2 { margin:20px 8px 8px; font-size:16px; font-weight:500; }
  h3 { margin:16px 8px 6px; font-size:14px; font-weight:500; color:var(--secondary-text-color); }
  /* The week a link led to ("Edit its week"): under the toolbar once scrolled to */
  h3[data-fill-schedule] { scroll-margin-top:72px; }
  h3 [role="link"] { cursor:pointer; }
  h3 [role="link"]:hover { color:var(--primary-color); text-decoration:underline; }
  .box { padding:8px 16px; border-radius:var(--ha-card-border-radius, 12px); background:var(--card-background-color);
    border:1px solid var(--divider-color); }
  .grow { flex:1; }
  ${BADGE_STYLE}
  ${LINK_STYLE}
  .control .badge { font-size:13px; padding:3px 10px; }
  .btn { border:1px solid var(--divider-color); background:var(--card-background-color); color:var(--primary-text-color);
    padding:6px 12px; border-radius:8px; cursor:pointer; font:inherit; font-size:14px; min-height:36px; }
  .btn.primary { background:var(--primary-color); border-color:var(--primary-color); color:var(--text-primary-color, #fff); }
  .error { padding:6px 0; color:var(--error-color, #db4437); }
  .welcome { padding:16px 20px; margin-top:8px; }
  .welcome h2 { margin:4px 0 8px; font-size:20px; }
  .welcome h3 { margin:20px 0 8px; font-size:15px; font-weight:500; color:var(--primary-text-color); }
  .welcome p { margin:6px 0; line-height:1.5; }
  .picks { display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:6px 16px; }
  .pick { display:flex; align-items:center; gap:8px; min-height:40px; cursor:pointer; }
  .pick input { flex:none; width:18px; height:18px; margin:0; }
  .pick-name { display:flex; flex-direction:column; min-width:0; }
  .pick-name small { font-size:12px; color:var(--secondary-text-color); overflow:hidden; text-overflow:ellipsis; }
  .welcome .note { font-size:14px; color:var(--secondary-text-color); }
  .welcome [data-start], .welcome [data-navigate] { margin-top:8px; }
  .btn[disabled] { opacity:.5; cursor:default; }
  .notice { margin:8px 0 0; padding:10px 14px; border-radius:var(--ha-card-border-radius, 12px);
    background:var(--secondary-background-color); font-size:14px; }
  .notice a { color:var(--primary-color); margin-left:6px; }
  .next-steps { margin:8px 0 12px; padding:8px 16px 12px; }
  .next-head { display:flex; align-items:center; gap:8px; }
  .next-head h2 { flex:1; margin:8px 0; }
  .next-steps ul { margin:4px 0; padding-left:20px; line-height:1.6; }
  .notice.new-off { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; }
  .notice.new-off > span { flex:1 1 200px; }
  .notice-btns { display:flex; gap:8px; margin-left:auto; }
  .next-steps li > div { margin:4px 0 8px; }
  .crumbs { display:flex; align-items:baseline; gap:8px; min-width:0; }
  /* On a phone, the list's name gives way first: the page's name says where you are */
  .crumbs a { flex:0 1000 auto; min-width:1.5em; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
    color:inherit; opacity:.8; text-decoration:none; }
  .crumbs a:hover { opacity:1; text-decoration:underline; }
  .crumbs span:last-child { flex:0 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; }
  .crumbs .sep { flex:none; }
  .sep { opacity:.6; }
  /* The header, aligned with the surface below: the tile top right, the rest on the left; on
     a phone, the tile first */
  .head { display:grid; grid-template-columns:minmax(0, 1fr); gap:12px; margin:8px 0 16px; }
  .head .tile { order:-1; min-width:0; }
  .control { display:flex; align-items:center; gap:8px; margin-top:8px; }
  .about { font-size:14px; color:var(--secondary-text-color); }
  .about > div { padding:2px 0; }
  @media (min-width:600px) {
    .head { grid-template-columns:minmax(0, 1fr) minmax(240px, 320px); align-items:start; }
    .head .tile { order:0; grid-column:2; grid-row:1; }
    .head [data-fill] { grid-column:1; grid-row:1; }
  }
  .sheet { padding:4px 16px 16px; }
  .sheet h2 { margin:16px 0 8px; }
  .sheet h3 { position:relative; display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:20px 0 6px;
    padding-top:12px; border-top:1px solid var(--divider-color); }
  .sheet .h2-row { margin:24px 0 0; padding-top:16px; border-top:1px solid var(--divider-color); }
  .sheet .h2-row h2 { margin:0; }
  .sheet .hint { margin:4px 0 0; }
  /* One save bar for the sheet, at the bottom of the window while the sheet has edits not saved yet */
  [data-fill="savebar"] { position:sticky; bottom:0; z-index:8; }
  .sheet-savebar { display:flex; flex-wrap:wrap; align-items:center; gap:8px;
    margin:12px 0 0; padding:10px 16px; border-radius:var(--ha-card-border-radius, 12px);
    background:var(--card-background-color); box-shadow:0 -4px 12px rgba(0,0,0,.2); }
  .sheet-savebar .dirty { margin-right:auto; font-size:14px; }
  .sheet-savebar .btns { display:flex; gap:8px; margin-left:auto; }
  .sheet-savebar.leaving { outline:2px solid var(--warning-color, #ffa600); }
  .sheet-savebar .error { flex-basis:100%; order:-1; font-size:13px; color:var(--error-color, #db4437); }
  .page-more { min-width:40px; min-height:40px; border:0; border-radius:50%; background:transparent; color:inherit;
    font-size:20px; cursor:pointer; }
  .page-menu { top:52px; right:8px; color:var(--primary-text-color); }
  .mi.danger { color:var(--error-color, #db4437); }
  .menu-btns { display:flex; gap:8px; padding:6px 14px 8px; }
  .menu .sep { height:1px; margin:5px 0; background:var(--divider-color); }
  .menu { position:absolute; top:100%; right:0; z-index:12; min-width:200px; padding:6px 0; border-radius:10px;
    background:var(--card-background-color); border:1px solid var(--divider-color); box-shadow:0 6px 20px rgba(0,0,0,.25); }
  .mh { padding:4px 14px 6px; font-size:12px; color:var(--secondary-text-color); }
  .mi { display:block; width:100%; padding:8px 14px; border:0; background:transparent; text-align:left; cursor:pointer;
    font:inherit; font-size:14px; font-weight:normal; color:var(--primary-text-color); }
  .mi:hover { background:var(--secondary-background-color); }
  .btn.icon { min-width:32px; padding:4px 8px; }
  .btn.icon.on { border-color:var(--primary-color); color:var(--primary-color); }
  .h2-row { display:flex; align-items:center; gap:12px; margin-right:8px; }
  .h2-row h2 { flex:1; }
  .chip { border:1px solid var(--divider-color); border-radius:16px; padding:4px 12px; background:transparent;
    color:var(--secondary-text-color); font:inherit; font-size:13px; cursor:pointer; }
  .chip.on { border-color:var(--primary-color); color:var(--primary-color); }
  .hint { margin:0 8px; font-size:12px; color:var(--secondary-text-color); }
  .hint .touch { display:none; }
  @media (hover:none), (pointer:coarse) { .hint .mouse { display:none; } .hint .touch { display:inline; } }
`;

// The integration's own icons (`chauffage:<name>`), as HA's custom icon sets: the sidebar shows
// the panel's icon, drawn from the brand icon (weeks of slots and a clock)
const ICONS = {
  logo: 'M3.5 3h6v3h-6a1.5 1.5 0 0 1 0-3zM11 3h4v3h-4zM16 3h4.5a1.5 1.5 0 0 1 0 3H16z'
    + 'M3.5 8h4v3h-4a1.5 1.5 0 0 1 0-3zM9 8h5v3H9zM15 8h5.5a1.5 1.5 0 0 1 0 3H15z'
    + 'M3.5 13h6.5v3H3.5a1.5 1.5 0 0 1 0-3zM3.5 18h2.5v3H3.5a1.5 1.5 0 0 1 0-3zM7 18h3v3H7z'
    + 'M17 11.5a6 6 0 1 1 0 12a6 6 0 1 1 0-12zM17 13a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9z'
    + 'M16.25 14.5h1.5v3.1l2 1.2-.75 1.3-2.75-1.6z',
};
window.customIcons = window.customIcons || {};
window.customIcons.chauffage = {
  getIcon: async (name) => ({ path: ICONS[name] || ICONS.logo }),
  getIconList: async () => Object.keys(ICONS).map((name) => ({ name })),
};

// Guards: the file may be loaded twice (the integration, and a copy left in www/ by the v0.1
// package or a dashboard resource); define things only once.
function defineElements() {
  if (!customElements.get('chauffage-programme-card')) customElements.define('chauffage-programme-card', ChauffageProgrammeCard);
  if (!customElements.get('chauffage-moreinfo')) customElements.define('chauffage-moreinfo', ChauffageMoreInfo);
  if (!customElements.get('chauffage-programme-card-editor')) customElements.define('chauffage-programme-card-editor', ChauffageProgrammeCardEditor);
  if (!customElements.get('chauffage-thermostat-card')) customElements.define('chauffage-thermostat-card', ChauffageThermostatCard);
  if (!customElements.get('chauffage-thermostat-card-editor')) customElements.define('chauffage-thermostat-card-editor', ChauffageThermostatCardEditor);
  if (!customElements.get('chauffage-rooms-card')) customElements.define('chauffage-rooms-card', ChauffageRoomsCard);
  if (!customElements.get('chauffage-summary-card')) customElements.define('chauffage-summary-card', ChauffageSummaryCard);
  if (!customElements.get('chauffage-rooms-card-editor')) customElements.define('chauffage-rooms-card-editor', ChauffageRoomsCardEditor);
  if (!customElements.get('chauffage-summary-card-editor')) customElements.define('chauffage-summary-card-editor', ChauffageSummaryCardEditor);
  if (!customElements.get('chauffage-panel')) customElements.define('chauffage-panel', ChauffagePanel);
  if (!customElements.get(SETTINGS_DIALOG)) customElements.define(SETTINGS_DIALOG, ChauffageSettingsDialog);
}
defineElements();
// The integration's module is loaded in parallel with HA's frontend, which replaces
// `customElements` with a scoped registry polyfill that ignores elements defined before
// (issue #2). The polyfill defines <home-assistant> in the registry it replaced: define the
// elements again, in the registry in place then.
customElements.whenDefined('home-assistant').then(defineElements);

// DOM search through shadow roots
function deepQuery(root, selector, depth = 0) {
  if (!root || depth > 12) return null;
  const found = root.querySelector(selector);
  if (found) return found;
  for (const el of root.querySelectorAll('*')) {
    if (el.shadowRoot) {
      const r = deepQuery(el.shadowRoot, selector, depth + 1);
      if (r) return r;
    }
  }
  return null;
}

// Watches the more-info dialog while it is open and (re)inserts the block
function watchMoreInfo(entityId) {
  clearInterval(window.__chauffageMoreInfoTimer);
  let tries = 0;
  let injected = false;
  const tick = () => {
    tries += 1;
    const ha = document.querySelector('home-assistant');
    const hass = ha && ha.hass;
    const dialog = ha && ha.shadowRoot && ha.shadowRoot.querySelector('ha-more-info-dialog');
    // Displayed entity: the dialog's internal property when available, otherwise the event's
    const current = dialog && ('_entityId' in dialog ? dialog._entityId : entityId);
    if (!hass || !dialog || !current) {
      if (injected || tries > 25) clearInterval(window.__chauffageMoreInfoTimer);
      return;
    }
    const weeks = dataSource(hass).weeks();
    // Location: end of the dialog's "info" view; otherwise right after the thermostat controls
    const info = deepQuery(dialog.shadowRoot, 'ha-more-info-info');
    const content = info ? null : deepQuery(dialog.shadowRoot, 'more-info-content');
    const host = info ? info.shadowRoot || info : content && content.parentNode;
    if (!host) return; // another dialog tab (history, settings…)
    let block = host.querySelector('chauffage-moreinfo');
    if (!current.startsWith('climate.') || !weeks[current]) {
      if (block) block.remove();
      return;
    }
    if (!block) {
      block = document.createElement('chauffage-moreinfo');
      if (info) host.appendChild(block);
      else content.after(block);
    }
    injected = true;
    block.entity = current;
    block.hass = hass;
  };
  // Immediate update (avoids briefly showing the previous thermostat's block), then on the
  // next frame (dialog rendering), then continuously while the dialog is open
  tick();
  requestAnimationFrame(tick);
  window.__chauffageMoreInfoTimer = setInterval(tick, 400);
}

if (!window.__chauffageMoreInfoListener) {
  window.__chauffageMoreInfoListener = true;
  window.addEventListener('hass-more-info', (e) => {
    const id = e.detail && e.detail.entityId;
    if (id) watchMoreInfo(id);
  });
}

function pickerLocale() {
  const lang = (typeof document !== 'undefined' && document.documentElement.lang) || (typeof navigator !== 'undefined' && navigator.language);
  return makeLocale(null, lang);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'chauffage-programme-card')) window.customCards.push({
  type: 'chauffage-programme-card',
  // Read when the dialog opens: in the language of HA's interface (the lang of the page)
  get name() { return pickerLocale().t('cardName'); },
  get description() { return pickerLocale().t('cardDescription'); },
  preview: true,
  documentationURL: 'https://github.com/armellarcier/ha-chauffage#readme',
  // "By entity" tab (HA 2026.6+): the card for the thermostat chosen
  getEntitySuggestion: (hass, entityId) => (entityId.startsWith('climate.')
    ? { config: { type: 'custom:chauffage-programme-card', thermostats: [entityId] } }
    : null),
});

if (!window.customCards.some((c) => c.type === 'chauffage-thermostat-card')) window.customCards.push({
  type: 'chauffage-thermostat-card',
  get name() { return pickerLocale().t('thermostatCardName'); },
  get description() { return pickerLocale().t('thermostatCardDescription'); },
  preview: true,
  documentationURL: 'https://github.com/armellarcier/ha-chauffage#readme',
  // "By entity" tab (HA 2026.6+): this thermostat's card
  getEntitySuggestion: (hass, entityId) => (entityId.startsWith('climate.')
    ? { config: { type: 'custom:chauffage-thermostat-card', entity: entityId } }
    : null),
});

if (!window.customCards.some((c) => c.type === 'chauffage-rooms-card')) window.customCards.push({
  type: 'chauffage-rooms-card',
  get name() { return pickerLocale().t('roomsCardName'); },
  get description() { return pickerLocale().t('roomsCardDescription'); },
  preview: true,
  documentationURL: 'https://github.com/armellarcier/ha-chauffage#readme',
});

if (!window.customCards.some((c) => c.type === 'chauffage-summary-card')) window.customCards.push({
  type: 'chauffage-summary-card',
  get name() { return pickerLocale().t('summaryCardName'); },
  get description() { return pickerLocale().t('summaryCardDescription'); },
  preview: true,
  documentationURL: 'https://github.com/armellarcier/ha-chauffage#readme',
});

console.info(`%c ha-chauffage %c ${VERSION} `, 'background:#f57c00;color:#fff;border-radius:3px 0 0 3px', 'background:#555;color:#fff;border-radius:0 3px 3px 0');

// Exports for the tests (tests/js); no effect on Home Assistant, which loads this file as a module.
export {
  tagSide,
  VERSION, I18N, compareVersions, makeLocale, toMin, toHM, parseDate, normalize, joined, parseDay, serializeDay, parseTime,
  overridePieces, overrideLabel, planText, CHIP_STYLE, STYLE, MORE_INFO_STYLE, FIELD_BOX, chipTextColor, coolColor, derivedCoolColor, valueOn, presetModes, slotModeOn, historyDays, rowsOfStates, MORE_INFO_CFG, INTEGRATION, dataSource,
  ChauffageProgrammeCard, ChauffageMoreInfo, ChauffageProgrammeCardEditor, ChauffageThermostatCard,
  ChauffagePanel, panelRoute, cardPlacements, leaveMoreInfo, ICONS, reloadPage,
};
