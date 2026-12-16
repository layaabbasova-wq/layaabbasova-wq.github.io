'use strict';

const device = document.querySelector('#device');
const prototype = document.querySelector('#prototype');
const launcher = document.querySelector('#flow');
const params = new URLSearchParams(location.search);
const embedded = window.parent !== window && params.get('embed') === '1';
document.documentElement.classList.toggle('is-embedded', embedded);
const dialog = document.querySelector('#details-dialog');
const detailsOverlay = document.querySelector('#details-overlay');
const dialogContent = document.querySelector('#dialog-content');
const scheme = matchMedia('(prefers-color-scheme: dark)');
const key = 'bitfit-prototype-v1';
const setsPerExercise = 3;
const exerciseData = {
  squat: ['Goblet squat', 'Legs', 12, 20],
  press: ['Dumbbell bench press', 'Chest', 10, 12],
  row: ['One-arm dumbbell row', 'Back', 12, 16],
  deadlift: ['Romanian deadlift', 'Legs', 10, 18],
  shoulder: ['Dumbbell shoulder press', 'Shoulders', 10, 10],
  curl: ['Hammer curl', 'Arms', 12, 10],
  plank: ['Plank shoulder tap', 'Core', 12, 0],
};
const exerciseIds = Object.keys(exerciseData);
const read = (storage, name, fallback) => {
  try { return JSON.parse(window[storage].getItem(key + name)) ?? fallback; }
  catch { return fallback; }
};
const write = (storage, name, value) => {
  try { window[storage].setItem(key + name, JSON.stringify(value)); }
  catch { /* The current flow works without storage. */ }
};
let routine = read('localStorage', 'routine', { name: 'Full Body Foundation', ids: ['squat', 'press', 'row'] });
let workout = read('sessionStorage', 'workout', null);
let history = read('localStorage', 'history', []);
let preference = read('localStorage', 'theme', 'light');
let settings = read('localStorage', 'settings', [true, true, true, false]);
let favourite = read('localStorage', 'favourite', false);
let view = 'home';
let draft;
let appearanceReturn = 'home';
let libraryReturn = 'home';
let builderReturn = 'home';
let detailReturn = 'home';
let finishReturn = 'tracking';
const colour = () => preference === 'system' ? scheme.matches ? 'dark' : 'light' : preference;
const saveWorkout = () => write('sessionStorage', 'workout', workout);
const announce = message => { document.querySelector('#status').textContent = message; };
const named = (name, root = device) => root.querySelector('[data-name="' + name + '"]');
const allNamed = (name, root = device) => [...root.querySelectorAll('[data-name="' + name + '"]')];
const directText = root => [...root.children].filter(node => node.tagName === 'P');
const text = (node, value) => { if (node) node.textContent = value; };
const nameOf = id => exerciseData[id]?.[0] ?? 'Exercise';
const total = () => workout.ids.length * setsPerExercise;
const activeId = () => workout.ids[Math.floor(workout.logs.length / setsPerExercise)];
const setIndex = () => workout.logs.length % setsPerExercise;
const restActive = () => workout.restUntil !== null;
const time = value => {
  const seconds = Math.max(0, Math.ceil(value / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
};
function button(node, action, label, value) {
  if (!node) return null;
  if (node.tagName !== 'BUTTON') {
    const replacement = document.createElement('button');
    for (const attribute of node.attributes) replacement.setAttribute(attribute.name, attribute.value);
    replacement.append(...node.childNodes);
    node.replaceWith(replacement);
    node = replacement;
  }
  node.type = 'button';
  node.dataset.action = action;
  if (label) node.setAttribute('aria-label', label);
  if (value !== undefined) node.dataset.value = value;
  return node;
}
const control = (name, action, label, value) => button(named(name), action, label, value);

function image(layer, source, className = 'prototype-poster') {
  if (!layer) return;
  const photo = document.createElement('img');
  photo.src = source;
  photo.alt = '';
  photo.className = className;
  layer.replaceChildren(photo);
}

function setModal(name, label, original = false) {
  const sheet = named(name);
  sheet.classList.add(original ? 'original-sheet' : 'bitfit-popup');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', label);
  sheet.setAttribute('aria-modal', 'true');
  const heading = named('Sheet heading', sheet);
  const [, description] = directText(heading);
  description.id = 'sheet-description';
  sheet.setAttribute('aria-describedby', description.id);
  const scrim = control('Scrim', 'dismiss', 'Close ' + label);
  if (!original) scrim.classList.add('popup-scrim');
  scrim.tabIndex = -1;
  scrim.setAttribute('aria-hidden', 'true');
  for (const sibling of sheet.parentElement.children) {
    if (sibling !== sheet && sibling !== scrim) sibling.inert = true;
  }
  if (original) return sheet;
  const close = button(document.createElement('button'), 'dismiss', 'Close ' + label);
  close.className = 'popup-close';
  close.textContent = '×';
  named('Grabber', sheet).remove();
  heading.append(close);
  return sheet;
}

function wireHome() {
  const details = named('Routine details');
  text(directText(details)[1], routine.name);
  text(details.querySelector('div p'), routine.ids.length + ' exercises · ' + routine.ids.length * setsPerExercise + ' sets');
  control('Saved routine', 'detail', 'View ' + routine.name);
  if (workout) text(named('Start action').querySelector('p'), 'Resume workout');
  control('Start action', workout ? 'start' : 'detail');
  control('Build routine action', 'build');
  control('Appearance control', 'appearance', 'Change appearance');
}

function wireNavigation() {
  for (const node of allNamed('Navigation item')) {
    const name = node.textContent.trim().toLowerCase();
    const destination = { home: 'home', library: 'library', workouts: 'library', history: 'history' }[name];
    if (destination && view !== destination) button(node, destination);
    else if (destination) node.setAttribute('aria-current', 'page');
  }
}

function wireIntro() {
  const sheet = setModal('Intro video sheet', 'Meet BitFit', true);
  image(named('Video', sheet), 'media/intro-poster.png');
  control('Intro video thumbnail', 'player', 'Play 15-second BitFit preview');
  control('Watch intro action', 'player');
  control('Skip action', 'leave-intro', 'Skip intro and go to Home');
}

function wirePlayer() {
  const layer = device.querySelector('[data-name^="Video layer"]');
  const video = document.createElement('video');
  Object.assign(video, {
    src: 'media/bitfit-intro.mp4',
    poster: 'media/intro-player.png',
    controls: true,
    muted: true,
    playsInline: true,
    className: 'prototype-poster',
  });
  video.setAttribute('aria-label', 'BitFit introduction video');
  layer.replaceChildren(video);

  const sound = control('Sound toggle', 'intro-sound', 'Intro video sound');
  const updateSound = () => {
    text(sound.querySelector('p'), video.muted ? 'Sound off' : 'Sound on');
    sound.setAttribute('aria-pressed', String(!video.muted));
  };
  sound.addEventListener('click', () => { video.muted = !video.muted; });
  video.addEventListener('volumechange', updateSound);
  updateSound();

  const timer = [...device.querySelectorAll('p')].find(node => /0:04.*0:15/.test(node.textContent));
  const elapsed = named('Progress elapsed');
  const updateProgress = () => {
    const duration = video.duration || 15;
    text(timer, time(video.currentTime * 1000) + ' / ' + time(duration * 1000));
    elapsed.style.width = Math.min(382, video.currentTime / duration * 382) + 'px';
  };
  video.addEventListener('loadedmetadata', updateProgress);
  video.addEventListener('timeupdate', updateProgress);
  updateProgress();
  control('Close', 'leave-intro', 'Close video and go to Home');
  const continueButton = button(document.createElement('button'), 'leave-intro');
  continueButton.className = 'intro-continue';
  continueButton.textContent = 'Continue to Home';
  continueButton.hidden = true;
  device.firstElementChild.append(continueButton);
  video.addEventListener('ended', () => { continueButton.hidden = false; });
  video.play().catch(() => { /* Native controls remain available. */ });
}

function wireDetail() {
  const layer = device.querySelector('[data-name^="Video layer"]');
  if (view === 'settings') {
    image(layer, 'media/workout-poster.png');
    setModal('Settings sheet', 'Workout settings');
    const switches = [...device.querySelectorAll('[data-name^="Setting ·"]')];
    switches.forEach((node, index) => {
      const toggle = button(node, 'setting', node.querySelector('p').textContent.trim(), index);
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-checked', String(settings[index]));
      const track = toggle.lastElementChild;
      track.className = 'setting-track';
      track.setAttribute('aria-hidden', 'true');
      track.replaceChildren();
    });
    control('Done action', 'detail');
    return;
  }
  const video = document.createElement('video');
  Object.assign(video, {
    id: 'workout-demo',
    src: 'media/bitfit-workout.mp4',
    poster: 'media/workout-poster.png',
    preload: 'metadata',
    muted: true,
    loop: true,
    playsInline: true,
    className: 'prototype-poster',
  });
  video.setAttribute('aria-label', 'Workout demonstration video');
  layer.replaceChildren(video);

  const playback = document.createElement('button');
  playback.type = 'button';
  playback.className = 'workout-video-toggle';
  playback.setAttribute('aria-controls', video.id);
  const updatePlayback = () => { playback.textContent = video.paused ? 'Play video' : 'Pause video'; };
  const play = () => video.play().catch(updatePlayback);
  playback.addEventListener('click', () => {
    if (video.paused) play();
    else video.pause();
  });
  video.addEventListener('play', updatePlayback);
  video.addEventListener('pause', updatePlayback);
  updatePlayback();
  device.firstElementChild.append(playback);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play();

  const title = [...device.querySelectorAll('p')].find(node => node.textContent.trim() === 'Full Body Foundation');
  text(title, routine.name);
  if (title) { title.style.maxWidth = '382px'; title.style.whiteSpace = 'normal'; }
  text(named('Info text').querySelector('p'), '35 min · ' + routine.ids.length * setsPerExercise + ' sets');
  control('Close', 'close-detail', detailReturn === 'library' ? 'Back to workout library' : 'Back to home');
  const star = control('Favourite', 'favourite', 'Favourite workout');
  star.setAttribute('aria-pressed', String(favourite));
  control('Workout settings', 'settings', 'Workout settings');
  control('Workout info', 'exercise-list', 'Workout information');
  control('Exercise list', 'exercise-list', 'Exercise list');
  const startLabel = [...named('Actions').querySelectorAll('p')].find(node => node.textContent.trim() === 'Start workout');
  button(startLabel?.parentElement, 'start');
}

function wireAppearance() {
  setModal('Appearance sheet', 'Appearance');
  [...named('Appearance options').children].forEach((node, index) => {
    const value = ['system', 'light', 'dark'][index];
    const toggle = button(node, 'theme', 'Use ' + value + ' appearance', value);
    toggle.setAttribute('aria-pressed', String(value === preference));
    const label = named('Option text', toggle).firstElementChild;
    const preview = document.createElement('span');
    preview.className = 'appearance-sample';
    preview.setAttribute('aria-hidden', 'true');
    preview.innerHTML = '<span></span><span></span><span></span>';
    toggle.replaceChildren(preview, label);
  });
  named('Sheet note').remove();
}

function inputIn(node, label, value, type = 'text') {
  const caption = node.querySelector('p');
  const field = document.createElement('input');
  field.className = caption.className.replace(/whitespace-nowrap/g, '');
  field.type = type;
  field.value = value;
  field.maxLength = 60;
  field.setAttribute('aria-label', label);
  caption.replaceWith(field);
  return field;
}
function selectIn(node, label, values, selected) {
  const field = document.createElement('select');
  field.className = 'filter-select';
  field.setAttribute('aria-label', label);
  for (const value of values) field.add(new Option(value, value));
  field.value = selected;
  node.append(field);
  return field;
}

function wireLibrary() {
  const building = view === 'builder';
  const nameRow = named('Routine name field');
  const nameLabel = nameRow.querySelector('p');
  const nameField = named('Editable name');
  if (building) {
    text(directText(named('Identity'))[1], 'Build routine');
    control('Close builder', 'close-builder', 'Cancel routine changes');
    const name = inputIn(nameField, 'Routine name', draft.name);
    name.placeholder = 'Name your routine';
    name.addEventListener('input', () => { draft.name = name.value; update(); });
  } else {
    control('Close builder', 'close-library', 'Back to ' + libraryReturn);
    text(nameLabel, 'Saved routine');
    text(nameField.querySelector('p'), routine.name);
    named('pencil', nameField)?.remove();
    button(nameField, 'detail', 'Open ' + routine.name);
  }
  const search = inputIn(named('Exercise search'), 'Search exercises', '', 'search');
  search.placeholder = 'Search exercises';
  const filters = allNamed('Filter control');
  const muscle = selectIn(filters[0], 'Muscle', ['All muscles', 'Legs', 'Chest', 'Back', 'Shoulders', 'Arms', 'Core'], 'All muscles');
  const equipment = selectIn(filters[1], 'Equipment', ['All equipment', 'Dumbbells', 'Bodyweight'], 'All equipment');
  const list = named('Exercise list viewport');
  const rows = allNamed('Exercise result', list);
  const plank = rows.at(-1).cloneNode(true);
  const details = named('Exercise details', plank);
  text(directText(details)[0], 'Plank shoulder tap');
  text(directText(details)[1], 'Core · Bodyweight');
  named('Movement preview', plank)?.replaceChildren();
  rows.at(-1).after(plank);
  rows.push(plank);
  const empty = document.createElement('p');
  empty.textContent = 'No matching exercises.';
  list.append(empty);
  const selectionIcon = selected => named('Selection action', rows[selected ? 0 : 3]).querySelector('img').getAttribute('src');
  const icons = [selectionIcon(false), selectionIcon(true)];
  rows.forEach((row, index) => {
    const action = named('Selection action', row);
    if (building) button(action, 'exercise', null, exerciseIds[index]);
    else action.hidden = true;
  });
  const primary = control('Save action', building ? 'save' : 'build');
  if (!building) {
    primary.querySelector('img').src = 'media/2fcb9.svg';
    text(primary.querySelector('p'), 'Build routine');
  }
  const count = directText(named('Results heading'))[1];
  function update() {
    let visible = 0;
    rows.forEach((row, index) => {
      const id = exerciseIds[index];
      const exercise = exerciseData[id];
      row.hidden = !exercise[0].toLowerCase().includes(search.value.trim().toLowerCase()) ||
        (muscle.value !== 'All muscles' && exercise[1] !== muscle.value) ||
        (equipment.value !== 'All equipment' && equipment.value !== (id === 'plank' ? 'Bodyweight' : 'Dumbbells'));
      if (!row.hidden) visible++;
      if (!building) return;
      const selected = draft.ids.includes(id);
      const action = row.querySelector('[data-action="exercise"]');
      action.setAttribute('aria-label', (selected ? 'Remove ' : 'Add ') + exercise[0]);
      action.setAttribute('aria-pressed', String(selected));
      text(action.querySelector('p'), selected ? 'Added' : 'Add');
      action.querySelector('img').src = icons[Number(selected)];
    });
    empty.hidden = visible > 0;
    text(count, visible + (visible === 1 ? ' result' : ' results'));
    text(filters[0].querySelector('p'), muscle.value);
    text(filters[1].querySelector('p'), equipment.value === 'Dumbbells' ? '✓ Dumbbells' : equipment.value);
    if (building) {
      primary.disabled = !draft.ids.length || !draft.name.trim();
      text(primary.querySelector('p'), draft.ids.length ? 'Save routine · ' + draft.ids.length + (draft.ids.length === 1 ? ' exercise' : ' exercises') : 'Add exercises to save');
    }
  }
  for (const field of [search, muscle, equipment]) field.addEventListener('input', update);
  list.addEventListener('click', event => {
    const selection = event.target.closest('[data-action="exercise"]');
    if (!selection) return;
    const id = selection.dataset.value;
    draft.ids = draft.ids.includes(id) ? draft.ids.filter(item => item !== id) : [...draft.ids, id];
    update();
  });
  update();
}

function wireWorkout() {
  const body = named('Session body');
  text(directText(body)[0], workout.name);
  const index = setIndex();
  const id = activeId();
  const exercise = exerciseData[id];
  const position = named('Exercise position');
  if (position) {
    text(directText(position)[0], 'Exercise ' + (Math.floor(workout.logs.length / setsPerExercise) + 1) + ' of ' + workout.ids.length);
    const details = directText(named('Exercise details'));
    text(details[0], exercise[0]);
    text(details[1], 'Set ' + (index + 1) + ' of ' + setsPerExercise + ' · ' + (id === 'plank' ? 'Bodyweight' : 'Dumbbell'));
    if (id !== 'squat') {
      const library = document.querySelector('#screen-library-' + colour()).content;
      const photo = named('Movement preview')?.querySelector('img');
      const newPhoto = allNamed('Exercise result', library)[exerciseIds.indexOf(id)]?.querySelector('img');
      if (photo && newPhoto) photo.src = newPhoto.getAttribute('src');
      else if (photo) photo.hidden = true;
    }
    allNamed('Set target').forEach((target, i) => {
      const field = i ? 'kg' : 'reps';
      const label = i ? 'weight' : 'reps';
      const value = directText(target)[0];
      value.id = 'set-' + field;
      text(value, workout[field]);
      for (const [name, amount] of [['Decrease', -1], ['Increase', 1]]) {
        const action = button(named(name, target), 'adjust', name + ' ' + label, amount);
        if (action) { action.dataset.field = field; action.classList.add('counter-action'); }
      }
    });
    allNamed('Set state').forEach((cell, i) => {
      cell.classList.add(i === index ? 'state-current' : 'state-other');
      const label = [...cell.querySelectorAll('p')].at(-1);
      text(label, i < index ? 'Done' : i === index ? 'Current' : 'Next');
    });
  }
  const percent = Math.round(workout.logs.length * 100 / total());
  const summary = directText(named('Completion summary'));
  text(summary[0], workout.logs.length + ' of ' + total() + ' sets complete');
  text(summary[1], percent + '%');
  const segments = named('Set progression');
  if (segments) {
    const markers = [...segments.children];
    markers.slice(total()).forEach(marker => { marker.hidden = true; });
    markers.forEach((marker, i) => marker.classList.add(i < workout.logs.length ? 'set-done' : 'set-next'));
  }
  const next = workout.ids[Math.floor(workout.logs.length / setsPerExercise) + 1];
  const nextMovement = named('Next movement');
  if (nextMovement) {
    const label = [...nextMovement.querySelectorAll('p')].at(-1);
    text(label, next ? nameOf(next) : 'Last exercise');
    label?.classList.add('set-next-text');
  }
  if (view === 'rest') {
    const restCard = named('Rest card');
    text(directText(named('Rest heading'))[1], 'Set ' + (index || setsPerExercise) + ' of ' + setsPerExercise + ' done');
    text(directText(restCard)[0], 'Next set: ' + exercise[0] + ', ' + workout.reps + ' reps at ' + workout.kg + ' kg');
    control('Adjust · −15 s', 'adjust-rest', 'Remove 15 seconds of rest', -15);
    control('Adjust · +15 s', 'adjust-rest', 'Add 15 seconds of rest', 15);
    const start = control('Start set action', 'next-set');
    text(start.querySelector('p'), 'Start set ' + (index + 1) + ' now');
  }
  if (view === 'tracking') control('Complete action', 'complete');
  if (view === 'paused') {
    const complete = named('Complete action');
    complete?.setAttribute('aria-disabled', 'true');
  }
  control('Pause action', view === 'paused' ? 'resume' : 'pause');
  control('Finish action', 'confirm');
  if (view === 'finish') {
    const sheet = setModal('Finish sheet', 'Finish this workout?');
    const logged = workout.logs.length;
    const [, copy] = directText(named('Sheet heading', sheet));
    text(copy, logged ? 'Your completed sets will be saved to History.' : 'No sets were logged. Ending now closes the session.');
    const recap = document.createElement('div');
    recap.className = 'finish-recap';
    recap.innerHTML = '<p></p><strong></strong><progress aria-label="Sets completed"></progress>';
    text(recap.querySelector('p'), workout.name);
    text(recap.querySelector('strong'), logged + ' of ' + total() + ' sets complete');
    const progress = recap.querySelector('progress');
    progress.max = total();
    progress.value = logged;
    named('Sheet heading', sheet).after(recap);
    const finish = control('Finish and save action', 'finish');
    const keepGoing = control('Keep going action', 'dismiss');
    if (!logged) text(finish.querySelector('p'), 'End session');
    finish.before(keepGoing);
  }
  updateClocks();
}
function updateClocks() {
  if (!workout) return;
  const elapsed = named('Elapsed time');
  const now = workout.pausedAt ?? Date.now();
  if (elapsed) text(directText(elapsed)[1], time(now - workout.startedAt - workout.pausedTotal));
  const rest = named('Rest timer');
  if (rest && restActive()) {
    const remaining = Math.max(0, workout.restUntil - now);
    text(directText(rest)[0], time(remaining));
    named('Elapsed rest').style.width = Math.max(0, 100 - remaining / 900) + '%';
  }
}
function setWorkoutValues(id) {
  const exercise = exerciseData[id];
  workout.reps = exercise[2];
  workout.kg = exercise[3];
}
function workoutView() {
  return workout.pausedAt !== null ? 'paused' : restActive() ? 'rest' : 'tracking';
}
function openWorkout() {
  if (!workout) {
    workout = { ...routine, logs: [], startedAt: Date.now(), pausedAt: null, pausedTotal: 0, restUntil: null };
    setWorkoutValues(activeId());
  }
  saveWorkout();
  show(workoutView());
}
function finishWorkout() {
  const logged = workout.logs.length;
  if (logged) {
    const entry = { name: workout.name, logs: workout.logs, total: total(), date: Date.now() };
    history = [entry, ...read('localStorage', 'history', history)].slice(0, 12);
    write('localStorage', 'history', history);
  }
  workout = null;
  saveWorkout();
  show(logged ? 'history' : 'home');
  announce(logged ? 'Workout saved to History.' : 'Workout closed.');
}

function wireHistory() {
  history = read('localStorage', 'history', history);
  control('Appearance control', 'appearance', 'Change appearance');
  const list = named('Completed sessions');
  const samples = [...list.children].map(row => button(row, 'sample-session'));
  const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });
  for (const [index, item] of [...history.entries()].reverse()) {
    const row = samples[0].cloneNode(true);
    const [title, summary, day] = directText(named('Session details', row));
    text(title, item.name);
    text(summary, item.logs.length + ' of ' + item.total + ' sets');
    text(day, date.format(item.date));
    button(row, 'session', 'Open ' + item.name, index);
    list.prepend(row);
  }
  control('View all history', 'history-list');
}
let dialogTrigger;
function openDialog(title, lines, trigger) {
  text(dialog.querySelector('h2'), title);
  const list = document.createElement('ul');
  for (const line of lines) {
    const item = document.createElement('li');
    text(item, line);
    list.append(item);
  }
  dialogContent.replaceChildren(list);
  dialogTrigger = trigger;
  device.firstElementChild.inert = true;
  device.append(detailsOverlay);
  detailsOverlay.hidden = false;
  dialog.show();
  dialogContent.scrollTop = 0;
  if (dialogContent.scrollHeight > dialogContent.clientHeight) dialogContent.tabIndex = 0;
  else dialogContent.removeAttribute('tabindex');
}

function closeDialog(restoreFocus = true) {
  if (!dialog.open) return;
  dialog.close();
  detailsOverlay.hidden = true;
  device.firstElementChild.inert = false;
  if (restoreFocus) dialogTrigger.focus({ preventScroll: true });
  dialogTrigger = null;
}

detailsOverlay.addEventListener('click', event => {
  if (event.target === detailsOverlay || event.target.closest('.popup-close')) closeDialog();
});

function show(next, focus = true) {
  closeDialog(false);
  const previous = view;
  if (next !== 'intro' && ['intro', 'player'].includes(previous)) write('localStorage', 'introSeen', true);
  view = next;
  const theme = colour();
  document.documentElement.dataset.theme = theme;
  launcher.value = [...launcher.options].some(option => option.value === view + '-' + theme) ? view + '-' + theme : '';
  if (embedded) launcher.dispatchEvent(new Event('bitfit:screenchange'));
  const template = document.querySelector('#screen-' + (view === 'builder' ? 'library' : view) + '-' + theme);
  device.querySelector('video')?.pause();
  device.replaceChildren(template.content.cloneNode(true));
  for (const bar of allNamed('Status bar')) bar.setAttribute('aria-hidden', 'true');
  for (const indicator of allNamed('Home indicator')) indicator.setAttribute('aria-hidden', 'true');
  if (view === 'home') wireHome();
  if (view === 'intro') wireIntro();
  if (view === 'player') wirePlayer();
  if (view === 'detail' || view === 'settings') wireDetail();
  if (view === 'appearance') wireAppearance();
  if (view === 'library' || view === 'builder') wireLibrary();
  if (['tracking', 'rest', 'paused', 'finish'].includes(view)) wireWorkout();
  if (view === 'history') wireHistory();
  if (['home', 'history'].includes(view)) wireNavigation();
  if (focus) {
    const root = device.firstElementChild;
    root.tabIndex = -1;
    const sheet = device.querySelector('[role="dialog"]');
    const introFocus = view === 'intro' ? named('Watch intro action')
      : view === 'player' ? named('Close')
      : null;
    const sheetFocus = view === 'finish' ? named('Keep going action') : sheet?.querySelector('button:not(.popup-close)');
    (introFocus ?? sheetFocus ?? root).focus({ preventScroll: true });
    if (sheet || introFocus) (sheet ?? introFocus).scrollIntoView({ block: 'nearest' });
    else window.scrollTo(0, 0);
  }
}
function dismiss() {
  if (view === 'finish') show(finishReturn);
  else if (view === 'settings') show('detail');
  else if (view === 'appearance') show(appearanceReturn);
  else show('home');
}
device.addEventListener('click', event => {
  const action = event.target.closest('button[data-action]');
  if (!action) return;
  const { value, field } = action.dataset;
  switch (action.dataset.action) {
    case 'home': case 'history': case 'intro': case 'player': case 'settings': show(action.dataset.action); break;
    case 'leave-intro': show('home'); break;
    case 'appearance': appearanceReturn = view; show('appearance'); break;
    case 'theme':
      preference = value;
      write('localStorage', 'theme', preference);
      show(appearanceReturn);
      break;
    case 'library': libraryReturn = view; show('library'); break;
    case 'close-library': show(libraryReturn); break;
    case 'build': builderReturn = view; draft = { name: '', ids: [] }; show('builder'); break;
    case 'close-builder': show(builderReturn); break;
    case 'detail':
      if (view !== 'settings') detailReturn = view === 'library' ? 'library' : 'home';
      show('detail');
      break;
    case 'close-detail': show(detailReturn); break;
    case 'save':
      routine = { name: draft.name.trim(), ids: draft.ids };
      write('localStorage', 'routine', routine);
      detailReturn = builderReturn;
      show('detail');
      announce('Routine saved.');
      break;
    case 'favourite':
      favourite = !favourite;
      write('localStorage', 'favourite', favourite);
      action.setAttribute('aria-pressed', String(favourite));
      announce(favourite ? 'Workout saved to favourites.' : 'Workout removed from favourites.');
      break;
    case 'exercise-list':
      openDialog(routine.name, routine.ids.map(id => nameOf(id) + ' · 3 sets'), action);
      break;
    case 'setting':
      settings[Number(value)] = !settings[Number(value)];
      action.setAttribute('aria-checked', String(settings[Number(value)]));
      write('localStorage', 'settings', settings);
      break;
    case 'start': openWorkout(); break;
    case 'adjust':
      workout[field] = Math.min(field === 'reps' ? 100 : 500, Math.max(field === 'reps' ? 1 : 0, workout[field] + Number(value)));
      text(document.querySelector('#set-' + field), workout[field]);
      saveWorkout();
      break;
    case 'complete': {
      const id = activeId();
      workout.logs.push({ id, reps: workout.reps, kg: workout.kg });
      if (workout.logs.length === total()) { finishWorkout(); break; }
      if (activeId() !== id) setWorkoutValues(activeId());
      workout.restUntil = settings[2] ? Date.now() + 90_000 : null;
      saveWorkout();
      show(workoutView());
      announce('Set complete.');
      break;
    }
    case 'adjust-rest': {
      const now = Date.now();
      workout.restUntil = now + Math.max(0, Math.min(300_000, Math.max(0, workout.restUntil - now) + Number(value) * 1000));
      updateClocks();
      saveWorkout();
      break;
    }
    case 'next-set': workout.restUntil = null; saveWorkout(); show('tracking'); break;
    case 'pause': workout.pausedAt = Date.now(); saveWorkout(); show('paused'); break;
    case 'resume': {
      const pausedFor = Date.now() - workout.pausedAt;
      workout.pausedTotal += pausedFor;
      if (restActive()) workout.restUntil += pausedFor;
      workout.pausedAt = null;
      saveWorkout();
      show(workoutView());
      break;
    }
    case 'confirm': finishReturn = view; show('finish'); break;
    case 'dismiss': dismiss(); break;
    case 'finish': finishWorkout(); break;
    case 'session': {
      const item = history[Number(value)];
      openDialog(item.name, item.logs.map(log => nameOf(log.id) + ' · ' + log.reps + ' reps · ' + log.kg + ' kg'), action);
      break;
    }
    case 'sample-session': {
      const [title, ...copy] = directText(named('Session details', action)).map(node => node.textContent.trim());
      openDialog(title, [...copy, 'Sample session from the original design.'], action);
      break;
    }
    case 'history-list':
      openDialog('Workout history', history.length ? history.map(item => item.name + ' · ' + item.logs.length + ' recorded sets') : ['Complete a demo workout to see it here.'], action);
      break;
  }
});
device.addEventListener('keydown', event => {
  if (event.key === 'Escape' && dialog.open) {
    event.preventDefault();
    closeDialog();
    return;
  }
  if (event.key === 'Escape' && ['intro', 'player', 'appearance', 'settings', 'finish'].includes(view)) {
    event.preventDefault();
    dismiss();
  }
  const sheet = event.target.closest('dialog, [role="dialog"]');
  if (event.key !== 'Tab' || !sheet) return;
  const controls = [...sheet.querySelectorAll('button:not([disabled]), [tabindex="0"]:not(button)')];
  const first = controls[0];
  const last = controls.at(-1);
  if (event.shiftKey ? event.target === first : event.target === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});
launcher.addEventListener('change', () => {
  const [next, theme] = launcher.value.split('-');
  if (!next) return;
  if (next === 'detail') detailReturn = 'home';
  preference = theme;
  write('localStorage', 'theme', theme);
  show(next, !embedded);
});
scheme.addEventListener('change', () => { if (preference === 'system') show(view, false); });
const size = () => {
  const scale = prototype.getBoundingClientRect().width / 430;
  device.style.setProperty('--scale', scale);
};
new ResizeObserver(size).observe(prototype);
size();
const startWithIntro = embedded || params.get('start') === 'intro';
const initialView = workout ? workoutView() : read('localStorage', 'introSeen', false) ? 'home' : 'intro';
show(startWithIntro ? 'intro' : initialView, false);
setInterval(updateClocks, 250);
