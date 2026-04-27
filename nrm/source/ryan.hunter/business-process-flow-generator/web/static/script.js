// ===== Wizard State =====
let currentStep = 1;
const TOTAL_STEPS = 4;
let currentDiagramId = null;
let editingStepIndex = null;
let editingDecisionIndex = null;
let pathNavStack = [];

const model = {
    processName: '',
    trigger: '',
    actors: [],
    steps: [],       // { actor, description }
    decisions: [],   // { afterStepIndex, question, yesPath: {steps, decision, route}, noPath: {steps, decision, route} }
};

// ===== DOM Refs =====
const $ = (id) => document.getElementById(id);

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
    // Nav buttons
    $('btn-prev').addEventListener('click', prevStep);
    $('btn-next').addEventListener('click', nextStep);
    $('btn-generate').addEventListener('click', handleGenerate);

    // Step 2: Actors
    $('btn-add-actor').addEventListener('click', addActor);
    $('actor-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addActor(); }
    });

    // Step 3: Steps
    $('btn-add-step').addEventListener('click', addStep);
    $('step-description-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addStep(); }
    });
    $('step-actor-select').addEventListener('change', onActorSelectChange);
    $('btn-confirm-new-actor').addEventListener('click', confirmNewActorInline);
    $('btn-cancel-new-actor').addEventListener('click', cancelNewActorInline);
    $('new-actor-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); confirmNewActorInline(); }
        if (e.key === 'Escape') { cancelNewActorInline(); }
    });

    // Step 3: Decisions
    $('btn-add-decision').addEventListener('click', addDecision);

    // Path editor
    $('btn-path-add-step').addEventListener('click', addPathStepEditor);
    $('path-step-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addPathStepEditor(); }
    });
    $('btn-path-add-decision').addEventListener('click', addPathDecisionEditor);
    $('path-decision-question').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addPathDecisionEditor(); }
    });
    // Route select is now part of the step form — no separate change handler needed

    // Modal close on background
    ['processingModal', 'diagramModal', 'errorModal'].forEach(id => {
        $(id).addEventListener('click', (e) => {
            if (e.target.id === id && id !== 'processingModal') {
                $(id).style.display = 'none';
            }
        });
    });

    updateNavButtons();
    console.log('Wizard loaded');
});

// ===== Navigation =====
function setStep(n) {
    // Save fields from current step before leaving
    saveCurrentStepFields();

    // Reset path navigation when leaving step 3
    if (currentStep === 3 && n !== 3) {
        pathNavStack = [];
        const mfv = $('main-flow-view');
        const pev = $('path-editor-view');
        if (mfv) mfv.style.display = '';
        if (pev) pev.style.display = 'none';
    }

    currentStep = n;

    // Update step panels
    document.querySelectorAll('.wizard-step').forEach((el, i) => {
        el.classList.toggle('active', i + 1 === n);
    });

    // Update progress indicators
    document.querySelectorAll('.wizard-step-indicator').forEach((el) => {
        const s = parseInt(el.dataset.step);
        el.classList.remove('active', 'done');
        if (s === n) el.classList.add('active');
        else if (s < n) el.classList.add('done');
    });

    // Populate dynamic content when entering a step
    if (n === 3) { populateStepActorSelect(); populateDecisionAfterSelect(); }
    if (n === 4) renderReview();

    updateNavButtons();
}

function nextStep() {
    if (!validateStep(currentStep)) return;
    if (currentStep < TOTAL_STEPS) setStep(currentStep + 1);
}

function prevStep() {
    if (currentStep > 1) setStep(currentStep - 1);
}

function updateNavButtons() {
    $('btn-prev').disabled = currentStep === 1;
    $('btn-next').style.display = currentStep < TOTAL_STEPS ? 'inline-flex' : 'none';
    $('btn-generate').style.display = currentStep === TOTAL_STEPS ? 'inline-flex' : 'none';
}

// ===== Field Persistence =====
function saveCurrentStepFields() {
    if (currentStep === 1) {
        model.processName = $('process-name').value.trim();
        model.trigger = $('process-trigger').value.trim();
    }
}

// ===== Validation =====
function validateStep(step) {
    switch (step) {
        case 1: {
            const name = $('process-name').value.trim();
            const trigger = $('process-trigger').value.trim();
            if (!name) { flashField('process-name'); return false; }
            if (!trigger) { flashField('process-trigger'); return false; }
            model.processName = name;
            model.trigger = trigger;
            return true;
        }
        case 2:
            if (model.actors.length === 0) {
                flashHint('actor-hint');
                return false;
            }
            return true;
        case 3:
            if (model.steps.length === 0) {
                flashHint('step-hint');
                return false;
            }
            // Validate all decisions have both paths configured (recursive)
            for (let i = 0; i < model.decisions.length; i++) {
                const d = model.decisions[i];
                const yErr = validatePathObj(d.yesPath, `Decision "${d.question}" Yes path`);
                if (yErr) { alert(yErr); return false; }
                const nErr = validatePathObj(d.noPath, `Decision "${d.question}" No path`);
                if (nErr) { alert(nErr); return false; }
            }
            return true;
        default:
            return true;
    }
}

function flashField(id) {
    const el = $(id);
    el.style.borderColor = '#ef4444';
    el.focus();
    setTimeout(() => { el.style.borderColor = ''; }, 2000);
}

function validatePathObj(pathObj, label) {
    if (!pathObj) return `${label} is not configured.`;
    if (pathObj.steps.length === 0 && !pathObj.decision) {
        return `${label} needs at least one step or a decision.`;
    }
    if (pathObj.decision) {
        const yErr = validatePathObj(pathObj.decision.yesPath, `${label} > "${pathObj.decision.question}" Yes`);
        if (yErr) return yErr;
        const nErr = validatePathObj(pathObj.decision.noPath, `${label} > "${pathObj.decision.question}" No`);
        if (nErr) return nErr;
    }
    return null;
}

function flashHint(id) {
    const el = $(id);
    el.style.color = '#ef4444';
    el.style.fontWeight = '700';
    setTimeout(() => { el.style.color = ''; el.style.fontWeight = ''; }, 2000);
}

// ===== Step 2: Actors =====
function addActor() {
    const input = $('actor-input');
    const name = input.value.trim();
    if (!name) return;
    if (model.actors.some(a => a.toLowerCase() === name.toLowerCase())) {
        flashField('actor-input');
        return;
    }
    model.actors.push(name);
    input.value = '';
    input.focus();
    renderActorList();
}

function removeActor(index) {
    const actorName = model.actors[index];
    // Remove steps assigned to this actor
    model.steps = model.steps.filter(s => s.actor !== actorName);
    model.actors.splice(index, 1);
    renderActorList();
    renderStepList();
}

function renderActorList() {
    const ul = $('actor-list');
    ul.innerHTML = '';
    model.actors.forEach((name, i) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span class="item-text">${escapeHtml(name)}</span>
            <button type="button" class="item-remove" data-idx="${i}" title="Remove">&times;</button>
        `;
        li.querySelector('.item-remove').addEventListener('click', () => removeActor(i));
        ul.appendChild(li);
    });
    $('actor-hint').style.display = model.actors.length > 0 ? 'none' : '';
}

// ===== Step 3: Steps =====
function populateStepActorSelect(selectValue) {
    const sel = $('step-actor-select');
    const current = selectValue !== undefined ? selectValue : sel.value;
    sel.innerHTML = '<option value="">-- Select actor --</option>';
    model.actors.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a;
        if (a === current) opt.selected = true;
        sel.appendChild(opt);
    });
    // Always add the "+ Add new actor" option at the end
    const newOpt = document.createElement('option');
    newOpt.value = '__new__';
    newOpt.textContent = '+ Add new actor...';
    sel.appendChild(newOpt);
}

function onActorSelectChange() {
    if ($('step-actor-select').value === '__new__') {
        $('new-actor-inline').style.display = 'flex';
        $('new-actor-input').value = '';
        $('new-actor-input').focus();
    } else {
        $('new-actor-inline').style.display = 'none';
    }
}

function confirmNewActorInline() {
    const name = $('new-actor-input').value.trim();
    if (!name) { flashField('new-actor-input'); return; }
    if (model.actors.some(a => a.toLowerCase() === name.toLowerCase())) {
        // Actor already exists — just select it
        $('new-actor-inline').style.display = 'none';
        populateStepActorSelect(name);
        return;
    }
    model.actors.push(name);
    $('new-actor-inline').style.display = 'none';
    populateStepActorSelect(name);
    // Also update actor list if already rendered
    renderActorList();
}

function cancelNewActorInline() {
    $('new-actor-inline').style.display = 'none';
    $('step-actor-select').value = '';
}

function addStep() {
    const actor = $('step-actor-select').value;
    const desc = $('step-description-input').value.trim();
    if (!actor || actor === '__new__') { flashField('step-actor-select'); return; }
    if (!desc) { flashField('step-description-input'); return; }

    if (editingStepIndex !== null) {
        model.steps[editingStepIndex].actor = actor;
        model.steps[editingStepIndex].description = desc;
        cancelEditStep();
    } else {
        model.steps.push({ actor, description: desc });
    }

    $('step-description-input').value = '';
    $('step-description-input').focus();
    renderStepList();
}

function editStep(index) {
    editingStepIndex = index;
    const step = model.steps[index];
    $('step-actor-select').value = step.actor;
    $('step-description-input').value = step.description;
    $('step-description-input').focus();
    $('btn-add-step').textContent = 'Save Step';

    // Show cancel button
    let cancelBtn = $('btn-cancel-edit-step');
    if (!cancelBtn) {
        cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.id = 'btn-cancel-edit-step';
        cancelBtn.className = 'btn btn-small btn-cancel';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', cancelEditStep);
        $('btn-add-step').parentNode.insertBefore(cancelBtn, $('btn-add-step').nextSibling);
    }
    cancelBtn.style.display = 'inline-flex';

    renderStepList();
}

function cancelEditStep() {
    editingStepIndex = null;
    $('step-description-input').value = '';
    $('btn-add-step').textContent = 'Add Step';
    const cancelBtn = $('btn-cancel-edit-step');
    if (cancelBtn) cancelBtn.style.display = 'none';
    renderStepList();
}

function moveStepUp(index) {
    if (index <= 0) return;
    [model.steps[index - 1], model.steps[index]] = [model.steps[index], model.steps[index - 1]];
    // Adjust decision references
    model.decisions.forEach(d => {
        if (d.afterStepIndex === index) d.afterStepIndex = index - 1;
        else if (d.afterStepIndex === index - 1) d.afterStepIndex = index;
    });
    renderStepList();
}

function moveStepDown(index) {
    if (index >= model.steps.length - 1) return;
    [model.steps[index], model.steps[index + 1]] = [model.steps[index + 1], model.steps[index]];
    // Adjust decision references
    model.decisions.forEach(d => {
        if (d.afterStepIndex === index) d.afterStepIndex = index + 1;
        else if (d.afterStepIndex === index + 1) d.afterStepIndex = index;
    });
    renderStepList();
}

function removeStep(index) {
    if (editingStepIndex === index) cancelEditStep();
    else if (editingStepIndex !== null && editingStepIndex > index) editingStepIndex--;
    // Remove any decisions that reference this step index
    model.decisions = model.decisions.filter(d => d.afterStepIndex !== index);
    // Adjust decision indexes and route references for steps after the removed one
    model.decisions.forEach(d => {
        if (d.afterStepIndex > index) d.afterStepIndex--;
        fixRouteRefsForRemovedStep(d.yesPath, index);
        fixRouteRefsForRemovedStep(d.noPath, index);
    });
    model.steps.splice(index, 1);
    renderStepList();
}

function fixRouteRefsForRemovedStep(pathObj, removedIndex) {
    if (!pathObj) return;
    // Fix path-level route (legacy)
    if (pathObj.route && pathObj.route.startsWith('step_')) {
        const refIdx = parseInt(pathObj.route.replace('step_', ''));
        if (refIdx === removedIndex) pathObj.route = 'next';
        else if (refIdx > removedIndex) pathObj.route = 'step_' + (refIdx - 1);
    }
    // Fix per-step routes
    pathObj.steps.forEach(s => {
        if (s.route && s.route.startsWith('step_')) {
            const refIdx = parseInt(s.route.replace('step_', ''));
            if (refIdx === removedIndex) s.route = 'next';
            else if (refIdx > removedIndex) s.route = 'step_' + (refIdx - 1);
        }
    });
    if (pathObj.decision) {
        fixRouteRefsForRemovedStep(pathObj.decision.yesPath, removedIndex);
        fixRouteRefsForRemovedStep(pathObj.decision.noPath, removedIndex);
    }
}

function fixRouteRefsForRemovedDecision(pathObj, removedIndex) {
    if (!pathObj) return;
    // Fix path-level route (legacy)
    if (pathObj.route && pathObj.route.startsWith('decision_')) {
        const refIdx = parseInt(pathObj.route.replace('decision_', ''));
        if (refIdx === removedIndex) pathObj.route = 'next';
        else if (refIdx > removedIndex) pathObj.route = 'decision_' + (refIdx - 1);
    }
    // Fix per-step routes
    pathObj.steps.forEach(s => {
        if (s.route && s.route.startsWith('decision_')) {
            const refIdx = parseInt(s.route.replace('decision_', ''));
            if (refIdx === removedIndex) s.route = 'next';
            else if (refIdx > removedIndex) s.route = 'decision_' + (refIdx - 1);
        }
    });
    if (pathObj.decision) {
        fixRouteRefsForRemovedDecision(pathObj.decision.yesPath, removedIndex);
        fixRouteRefsForRemovedDecision(pathObj.decision.noPath, removedIndex);
    }
}

function renderStepList() { renderFlowList(); }
function renderDecisionList() { renderFlowList(); }

function buildInterleavedFlow() {
    const items = [];
    model.steps.forEach((s, i) => {
        items.push({ type: 'step', index: i });
    });
    // Insert decisions after their afterStepIndex step (in reverse so inserts don't shift)
    const sorted = model.decisions.map((d, i) => ({ ...d, _di: i })).sort((a, b) => b.afterStepIndex - a.afterStepIndex);
    sorted.forEach(d => {
        const pos = items.findIndex(it => it.type === 'step' && it.index === d.afterStepIndex);
        if (pos !== -1) {
            items.splice(pos + 1, 0, { type: 'decision', index: d._di });
        } else {
            items.push({ type: 'decision', index: d._di });
        }
    });
    return items;
}

function renderFlowList() {
    const ol = $('flow-list');
    ol.innerHTML = '';
    const items = buildInterleavedFlow();
    items.forEach(item => {
        const li = document.createElement('li');
        if (item.type === 'step') {
            const i = item.index;
            const s = model.steps[i];
            const isEditing = editingStepIndex === i;
            li.className = isEditing ? 'editing' : '';
            li.innerHTML = `
                <span class="item-text">${escapeHtml(s.description)}</span>
                <span class="step-actions">
                    <button type="button" class="btn-reorder" title="Move up" ${i === 0 ? 'disabled' : ''}>&#9650;</button>
                    <button type="button" class="btn-reorder" title="Move down" ${i === model.steps.length - 1 ? 'disabled' : ''}>&#9660;</button>
                    <button type="button" class="btn-edit" title="Edit">&#9998;</button>
                    <button type="button" class="item-remove" title="Remove">&times;</button>
                </span>
            `;
            const btns = li.querySelectorAll('.btn-reorder');
            btns[0].addEventListener('click', () => moveStepUp(i));
            btns[1].addEventListener('click', () => moveStepDown(i));
            li.querySelector('.btn-edit').addEventListener('click', () => editStep(i));
            li.querySelector('.item-remove').addEventListener('click', () => removeStep(i));
        } else {
            const di = item.index;
            li.style.listStyle = 'none';
            li.style.marginLeft = '-1.2em';
            li.innerHTML = renderDecisionTree(di);
            wireDecisionTreeEvents(li, di);
        }
        ol.appendChild(li);
    });
    $('step-hint').style.display = model.steps.length > 0 ? 'none' : '';
    populateDecisionAfterSelect();
}

// ===== Decision Tree Rendering =====
function renderDecisionTree(di) {
    const d = model.decisions[di];
    const isEditing = editingDecisionIndex === di;
    const yesConfigured = isPathObjConfigured(d.yesPath);
    const noConfigured = isPathObjConfigured(d.noPath);

    let html = `<div class="decision-tree ${isEditing ? 'editing' : ''}">`;
    html += `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.3em">`;
    html += `<div style="display:flex;align-items:flex-start;gap:0.5em">`;
    html += `<span style="color:#f59e0b;font-size:1.1rem" title="Decision">&#x25C7;</span>`;
    html += `<strong>${escapeHtml(d.question)}</strong>`;
    html += `</div>`;
    html += `<span class="step-actions">`;
    html += `<button type="button" class="btn-edit dt-edit" title="Edit question">&#9998;</button>`;
    html += `<button type="button" class="item-remove dt-remove" title="Remove">&times;</button>`;
    html += `</span></div>`;

    html += renderPathCard(di, 'yes', d.yesPath, yesConfigured);
    html += renderPathCard(di, 'no', d.noPath, noConfigured);

    if (!yesConfigured || !noConfigured) {
        html += `<p style="font-size:0.8rem;color:#ef4444;margin:0.4em 0 0 1.5em">Both paths must be configured.</p>`;
    }

    html += `</div>`;
    return html;
}

function renderNestedDecisionTree(pathDecision) {
    const yesConfigured = isPathObjConfigured(pathDecision.yesPath);
    const noConfigured = isPathObjConfigured(pathDecision.noPath);

    let html = `<div class="decision-tree">`;
    html += `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.3em">`;
    html += `<div style="display:flex;align-items:flex-start;gap:0.5em">`;
    html += `<span style="color:#f59e0b;font-size:1.1rem" title="Decision">&#x25C7;</span>`;
    html += `<strong>${escapeHtml(pathDecision.question)}</strong>`;
    html += `</div>`;
    html += `<span class="step-actions">`;
    html += `<button type="button" class="item-remove path-dt-remove" title="Remove">&times;</button>`;
    html += `</span></div>`;

    html += renderNestedPathCard('yes', pathDecision.yesPath, yesConfigured);
    html += renderNestedPathCard('no', pathDecision.noPath, noConfigured);

    if (!yesConfigured || !noConfigured) {
        html += `<p style="font-size:0.8rem;color:#ef4444;margin:0.4em 0 0 1.5em">Both paths must be configured.</p>`;
    }

    html += `</div>`;
    return html;
}

function isPathObjConfigured(pathObj) {
    if (!pathObj) return false;
    return pathObj.steps.length > 0 || pathObj.decision !== null;
}

function isTerminalRoute(route) {
    if (!route) return false;
    // back, step_N, decision_N lock the path — end/next do not
    return route === 'back' || route.startsWith('step_') || route.startsWith('decision_');
}

function renderPathCard(di, pathType, pathObj, configured) {
    const label = pathType === 'yes' ? '&#10004; Yes Path' : '&#10008; No Path';
    const color = pathType === 'yes' ? '#22c55e' : '#ef4444';

    let html = `<div class="decision-path-card" data-di="${di}" data-path="${pathType}" style="margin-left:1.5em;margin-top:0.5em;padding:0.5em 0.7em;border-left:3px solid ${color};background:#f8fafc;border-radius:0 4px 4px 0;cursor:pointer" title="Click to configure">`;
    html += `<div style="display:flex;align-items:center;justify-content:space-between">`;
    html += `<span style="font-weight:600;color:${color};font-size:0.9rem">${label}</span>`;

    if (configured) {
        html += `<span style="font-size:0.75rem;color:#22c55e;font-weight:600">&#10004; Configured</span>`;
    } else {
        html += `<span style="font-size:0.75rem;color:#94a3b8">Click to configure</span>`;
    }
    html += `</div>`;

    if (configured && pathObj) {
        html += `<div style="font-size:0.82rem;color:#64748b;margin-top:0.3em">`;
        html += formatPathObjSummary(pathObj);
        html += `</div>`;
    }

    html += `</div>`;
    return html;
}

function renderNestedPathCard(pathType, pathObj, configured) {
    const label = pathType === 'yes' ? '&#10004; Yes Path' : '&#10008; No Path';
    const color = pathType === 'yes' ? '#22c55e' : '#ef4444';

    let html = `<div class="decision-path-card nested-path-card" data-path="${pathType}" style="margin-left:1.5em;margin-top:0.5em;padding:0.5em 0.7em;border-left:3px solid ${color};background:#f8fafc;border-radius:0 4px 4px 0;cursor:pointer" title="Click to configure">`;
    html += `<div style="display:flex;align-items:center;justify-content:space-between">`;
    html += `<span style="font-weight:600;color:${color};font-size:0.9rem">${label}</span>`;

    if (configured) {
        html += `<span style="font-size:0.75rem;color:#22c55e;font-weight:600">&#10004; Configured</span>`;
    } else {
        html += `<span style="font-size:0.75rem;color:#94a3b8">Click to configure</span>`;
    }
    html += `</div>`;

    if (configured && pathObj) {
        html += `<div style="font-size:0.82rem;color:#64748b;margin-top:0.3em">`;
        html += formatPathObjSummary(pathObj);
        html += `</div>`;
    }

    html += `</div>`;
    return html;
}

function formatPathObjSummary(pathObj) {
    let parts = [];
    if (pathObj.steps.length > 0) {
        parts.push(pathObj.steps.map(s => {
            let text = escapeHtml(s.description);
            if (s.route && s.route !== 'next') {
                text += ` <span style="color:#6366f1">&rarr; ${escapeHtml(getRouteLabel(s.route))}</span>`;
            }
            return text;
        }).join(' &rarr; '));
    }
    if (pathObj.decision) {
        parts.push(`<span style="color:#f59e0b">&#x25C7;</span> ${escapeHtml(pathObj.decision.question)}`);
    }
    return parts.join(' <span style="color:#94a3b8">&rarr;</span> ');
}

function wireDecisionTreeEvents(li, di) {
    const editBtn = li.querySelector('.dt-edit');
    if (editBtn) editBtn.addEventListener('click', () => editDecision(di));
    const removeBtn = li.querySelector('.dt-remove');
    if (removeBtn) removeBtn.addEventListener('click', () => removeDecision(di));

    li.querySelectorAll('.decision-path-card').forEach(card => {
        card.addEventListener('click', () => {
            navigateToPath(di, card.dataset.path);
        });
    });
}

// ===== Path Navigation =====
function navigateToPath(di, pathType) {
    if (pathNavStack.length === 0) {
        pathNavStack.push({ di, pathType });
    } else {
        pathNavStack.push({ pathType });
    }
    showPathEditor();
}

function navigateBack() {
    pathNavStack.pop();
    if (pathNavStack.length === 0) {
        showMainFlow();
    } else {
        showPathEditor();
    }
}

function getActivePath() {
    if (pathNavStack.length === 0) return null;
    const first = pathNavStack[0];
    let path = model.decisions[first.di][first.pathType + 'Path'];
    for (let i = 1; i < pathNavStack.length; i++) {
        if (!path || !path.decision) return null;
        path = path.decision[pathNavStack[i].pathType + 'Path'];
    }
    return path;
}

function getActiveDecisionQuestion() {
    if (pathNavStack.length === 0) return '';
    if (pathNavStack.length === 1) {
        return model.decisions[pathNavStack[0].di].question;
    }
    const first = pathNavStack[0];
    let path = model.decisions[first.di][first.pathType + 'Path'];
    for (let i = 1; i < pathNavStack.length - 1; i++) {
        path = path.decision[pathNavStack[i].pathType + 'Path'];
    }
    return path.decision ? path.decision.question : '';
}

function showMainFlow() {
    pathNavStack = [];
    $('main-flow-view').style.display = '';
    $('path-editor-view').style.display = 'none';
    renderFlowList();
}

function showPathEditor() {
    $('main-flow-view').style.display = 'none';
    $('path-editor-view').style.display = '';
    renderPathBreadcrumb();
    renderPathEditorContent();
}

function renderPathBreadcrumb() {
    const bc = $('path-breadcrumb');
    let html = `<button type="button" class="btn btn-small btn-secondary bc-main" style="font-size:0.82rem">&#8592; Main Flow</button>`;

    for (let i = 0; i < pathNavStack.length; i++) {
        const entry = pathNavStack[i];
        let label;
        if (i === 0) {
            const d = model.decisions[entry.di];
            label = `${entry.pathType === 'yes' ? '\u2713 Yes' : '\u2717 No'}: ${d.question.substring(0, 30)}`;
        } else {
            const parentQ = getBreadcrumbDecisionQuestion(i);
            label = `${entry.pathType === 'yes' ? '\u2713 Yes' : '\u2717 No'}: ${parentQ.substring(0, 30)}`;
        }

        if (i < pathNavStack.length - 1) {
            html += ` <span style="color:#94a3b8">&rsaquo;</span> <button type="button" class="btn btn-small btn-secondary bc-level" data-level="${i}" style="font-size:0.82rem">${escapeHtml(label)}</button>`;
        } else {
            html += ` <span style="color:#94a3b8">&rsaquo;</span> <span style="font-size:0.85rem;font-weight:600;color:#334155">${escapeHtml(label)}</span>`;
        }
    }

    bc.innerHTML = html;

    bc.querySelector('.bc-main').addEventListener('click', showMainFlow);
    bc.querySelectorAll('.bc-level').forEach(btn => {
        btn.addEventListener('click', () => {
            const level = parseInt(btn.dataset.level);
            pathNavStack = pathNavStack.slice(0, level + 1);
            showPathEditor();
        });
    });
}

function getBreadcrumbDecisionQuestion(depthIndex) {
    const first = pathNavStack[0];
    let path = model.decisions[first.di][first.pathType + 'Path'];
    for (let i = 1; i < depthIndex; i++) {
        path = path.decision[pathNavStack[i].pathType + 'Path'];
    }
    return path.decision ? path.decision.question : '?';
}

function renderPathEditorContent() {
    const activePath = getActivePath();
    if (!activePath) { showMainFlow(); return; }

    const lastEntry = pathNavStack[pathNavStack.length - 1];
    const pathType = lastEntry.pathType;
    const color = pathType === 'yes' ? '#22c55e' : '#ef4444';
    const pathLabel = pathType === 'yes' ? 'Yes' : 'No';
    const decisionQ = getActiveDecisionQuestion();

    $('path-editor-title').innerHTML = `<span style="color:${color}">${pathLabel} Path</span>`;
    $('path-editor-desc').innerHTML = `Decision: <strong>${escapeHtml(decisionQ)}</strong> \u2014 Define the steps for this path.`;

    // Populate actor select
    const sel = $('path-actor-select');
    sel.innerHTML = '<option value="">-- Select actor --</option>';
    model.actors.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a;
        sel.appendChild(opt);
    });

    // Show/hide forms based on whether path has a decision or last step has terminal route
    const hasDecision = activePath.decision !== null;
    const lastStep = activePath.steps.length > 0 ? activePath.steps[activePath.steps.length - 1] : null;
    const lastStepTerminal = lastStep && isTerminalRoute(lastStep.route);
    const pathLocked = hasDecision || lastStepTerminal;
    $('path-step-form').style.display = pathLocked ? 'none' : '';
    $('path-decisions-section').style.display = pathLocked ? 'none' : '';

    // Populate route dropdown in the step form
    populatePathRouteSelect('next');

    // Clear inputs
    $('path-step-input').value = '';
    $('path-decision-question').value = '';

    // Render flow list
    renderPathFlowList();
}

function populatePathRouteSelect(currentRoute) {
    const sel = $('path-route-select');
    sel.innerHTML = '';
    sel.innerHTML += `<option value="next" ${currentRoute === 'next' ? 'selected' : ''}>Continue to next step</option>`;
    sel.innerHTML += `<option value="back" ${currentRoute === 'back' ? 'selected' : ''}>&#8617; Back to this decision</option>`;
    sel.innerHTML += `<option value="end" ${currentRoute === 'end' ? 'selected' : ''}>End process</option>`;
    model.steps.forEach((s, i) => {
        sel.innerHTML += `<option value="step_${i}" ${currentRoute === 'step_' + i ? 'selected' : ''}>Step ${i + 1}: ${escapeHtml(s.description.substring(0, 45))}</option>`;
    });
}

function renderPathFlowList() {
    const activePath = getActivePath();
    if (!activePath) return;

    const ol = $('path-flow-list');
    ol.innerHTML = '';

    // Render steps
    activePath.steps.forEach((s, i) => {
        const li = document.createElement('li');
        const routeHtml = s.route && s.route !== 'next'
            ? `<span class="item-route" style="display:block;font-size:0.8rem;color:#6366f1;margin-top:0.2em">&rarr; ${escapeHtml(getRouteLabel(s.route))}</span>`
            : '';
        li.innerHTML = `
            <span class="item-actor">${escapeHtml(s.actor)}</span>
            <span class="item-text">${escapeHtml(s.description)}</span>${routeHtml}
            <span class="step-actions">
                <button type="button" class="btn-reorder path-step-up" data-idx="${i}" title="Move up" ${i === 0 ? 'disabled' : ''}>&#9650;</button>
                <button type="button" class="btn-reorder path-step-down" data-idx="${i}" title="Move down" ${i === activePath.steps.length - 1 ? 'disabled' : ''}>&#9660;</button>
                <button type="button" class="item-remove path-step-remove" data-idx="${i}" title="Remove">&times;</button>
            </span>
        `;
        li.querySelector('.path-step-up').addEventListener('click', () => movePathStep(i, -1));
        li.querySelector('.path-step-down').addEventListener('click', () => movePathStep(i, 1));
        li.querySelector('.path-step-remove').addEventListener('click', () => removePathStepEditor(i));
        ol.appendChild(li);
    });

    // Render decision (if exists)
    if (activePath.decision) {
        const li = document.createElement('li');
        li.style.listStyle = 'none';
        li.style.marginLeft = '-1.2em';
        li.innerHTML = renderNestedDecisionTree(activePath.decision);

        const removeBtn = li.querySelector('.path-dt-remove');
        if (removeBtn) {
            removeBtn.addEventListener('click', () => {
                activePath.decision = null;
                showPathEditor();
            });
        }

        li.querySelectorAll('.nested-path-card').forEach(card => {
            card.addEventListener('click', () => {
                navigateToPath(null, card.dataset.path);
            });
        });

        ol.appendChild(li);
    }

    $('path-step-hint').style.display = (activePath.steps.length > 0 || activePath.decision) ? 'none' : '';

    // Show terminal route summary below the list when last step has terminal route
    const routeSummary = document.getElementById('path-route-summary');
    if (routeSummary) routeSummary.remove();
    const lastStep = activePath.steps.length > 0 ? activePath.steps[activePath.steps.length - 1] : null;
    if (lastStep && isTerminalRoute(lastStep.route) && !activePath.decision) {
        const div = document.createElement('div');
        div.id = 'path-route-summary';
        div.style.cssText = 'margin-top:0.8em;padding:0.6em 0.8em;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;display:flex;align-items:center;justify-content:space-between';
        div.innerHTML = `
            <span style="font-size:0.88rem;color:#15803d"><strong>Route:</strong> ${escapeHtml(getRouteLabel(lastStep.route))}</span>
            <button type="button" class="btn btn-small btn-secondary" id="btn-clear-route" style="font-size:0.8rem">Change</button>
        `;
        ol.parentNode.insertBefore(div, ol.nextSibling);
        document.getElementById('btn-clear-route').addEventListener('click', () => {
            lastStep.route = 'next';
            renderPathEditorContent();
        });
    }
}

// Path editor actions
function addPathStepEditor() {
    const activePath = getActivePath();
    if (!activePath || activePath.decision) return;
    const lastStep = activePath.steps.length > 0 ? activePath.steps[activePath.steps.length - 1] : null;
    if (lastStep && isTerminalRoute(lastStep.route)) return;

    const actor = $('path-actor-select').value;
    const desc = $('path-step-input').value.trim();
    const route = $('path-route-select').value || 'next';
    if (!actor) { flashField('path-actor-select'); return; }
    if (!desc) { flashField('path-step-input'); return; }

    activePath.steps.push({ actor, description: desc, route });
    $('path-step-input').value = '';
    // Re-render full editor to show/hide form if terminal step was removed
    renderPathEditorContent();
}

function removePathStepEditor(index) {
    const activePath = getActivePath();
    if (!activePath) return;
    activePath.steps.splice(index, 1);
    // Re-render full editor to show/hide form if terminal step was removed
    renderPathEditorContent();
}

function movePathStep(index, direction) {
    const activePath = getActivePath();
    if (!activePath) return;
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= activePath.steps.length) return;
    [activePath.steps[index], activePath.steps[newIndex]] = [activePath.steps[newIndex], activePath.steps[index]];
    renderPathFlowList();
}

function addPathDecisionEditor() {
    const activePath = getActivePath();
    if (!activePath || activePath.decision) return;
    const lastStep = activePath.steps.length > 0 ? activePath.steps[activePath.steps.length - 1] : null;
    if (lastStep && isTerminalRoute(lastStep.route)) return;

    const question = $('path-decision-question').value.trim();
    if (!question) { flashField('path-decision-question'); return; }

    activePath.decision = {
        question,
        yesPath: { steps: [], decision: null, route: 'next' },
        noPath: { steps: [], decision: null, route: 'next' }
    };

    $('path-decision-question').value = '';
    showPathEditor();
}

// ===== Route Label Helper =====
function getRouteLabel(route) {
    if (!route || route === 'next') return 'Continue to next step';
    if (route === 'end') return 'End process';
    if (route === 'back') return 'Back to this decision';
    if (route.startsWith('step_')) {
        const idx = parseInt(route.replace('step_', ''));
        const target = model.steps[idx];
        return target ? `Go to Step ${idx + 1}: ${target.description.substring(0, 40)}` : 'Continue to next step';
    }
    if (route.startsWith('decision_')) {
        const idx = parseInt(route.replace('decision_', ''));
        const target = model.decisions[idx];
        return target ? `Go to Decision: ${target.question.substring(0, 40)}` : 'Continue to next step';
    }
    return 'Continue to next step';
}

// ===== Decisions =====
function populateDecisionAfterSelect() {
    const sel = $('decision-after-select');
    const current = sel.value;
    sel.innerHTML = '<option value="">-- Select step --</option>';
    model.steps.forEach((s, i) => {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = `${i + 1}. ${s.actor}: ${s.description.substring(0, 50)}`;
        sel.appendChild(opt);
    });
    if (current) sel.value = current;
}

function addDecision() {
    const afterIdx = $('decision-after-select').value;
    const question = $('decision-question').value.trim();

    if (afterIdx === '') { flashField('decision-after-select'); return; }
    if (!question) { flashField('decision-question'); return; }

    if (editingDecisionIndex !== null) {
        model.decisions[editingDecisionIndex].afterStepIndex = parseInt(afterIdx);
        model.decisions[editingDecisionIndex].question = question;
        cancelEditDecision();
    } else {
        model.decisions.push({
            afterStepIndex: parseInt(afterIdx),
            question,
            yesPath: { steps: [], decision: null, route: 'next' },
            noPath: { steps: [], decision: null, route: 'next' },
        });
    }

    // Clear inputs
    $('decision-question').value = '';
    $('decision-after-select').value = '';
    renderFlowList();
}

function editDecision(index) {
    editingDecisionIndex = index;
    const d = model.decisions[index];

    populateDecisionAfterSelect();
    $('decision-after-select').value = d.afterStepIndex;
    $('decision-question').value = d.question;
    $('decision-question').focus();
    $('btn-add-decision').textContent = 'Save Decision';

    // Show cancel button
    let cancelBtn = $('btn-cancel-edit-decision');
    if (!cancelBtn) {
        cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.id = 'btn-cancel-edit-decision';
        cancelBtn.className = 'btn btn-small btn-cancel';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.style.marginLeft = '0.5rem';
        cancelBtn.addEventListener('click', cancelEditDecision);
        $('btn-add-decision').parentNode.insertBefore(cancelBtn, $('btn-add-decision').nextSibling);
    }
    cancelBtn.style.display = 'inline-flex';

    renderFlowList();
}

function cancelEditDecision() {
    editingDecisionIndex = null;
    $('decision-question').value = '';
    $('decision-after-select').value = '';
    $('btn-add-decision').textContent = 'Add Decision';
    const cancelBtn = $('btn-cancel-edit-decision');
    if (cancelBtn) cancelBtn.style.display = 'none';
    renderFlowList();
}

function removeDecision(index) {
    if (editingDecisionIndex === index) cancelEditDecision();
    else if (editingDecisionIndex !== null && editingDecisionIndex > index) editingDecisionIndex--;
    model.decisions.splice(index, 1);
    // Fix route references in remaining decisions
    model.decisions.forEach(d => {
        fixRouteRefsForRemovedDecision(d.yesPath, index);
        fixRouteRefsForRemovedDecision(d.noPath, index);
    });
    renderFlowList();
}

// ===== Step 4: Review =====
function renderReview() {
    const panel = $('review-content');

    // Build interleaved steps + decisions
    const items = buildInterleavedFlow();
    let flowHtml = '';
    let stepNum = 0;
    items.forEach(item => {
        if (item.type === 'step') {
            const s = model.steps[item.index];
            stepNum++;
            flowHtml += `<li value="${stepNum}">${escapeHtml(s.description)}</li>`;
        } else {
            const di = item.index;
            const d = model.decisions[di];
            flowHtml += `<li style="list-style:none;margin-left:-1.2em;padding:0.3em 0">`;
            flowHtml += `<span style="color:#f59e0b;font-size:1rem">&#x25C7;</span> <strong>${escapeHtml(d.question)}</strong>`;
            flowHtml += `<div style="margin-left:1.4em;font-size:0.85rem;color:#64748b">`;
            flowHtml += `<div>&#10004; Yes: ${formatPathObjReview(d.yesPath)}</div>`;
            flowHtml += `<div>&#10008; No: ${formatPathObjReview(d.noPath)}</div>`;
            flowHtml += `</div></li>`;
        }
    });

    panel.innerHTML = `
        <div class="review-section">
            <h3>Process</h3>
            <p><strong>${escapeHtml(model.processName)}</strong></p>
            <p>Trigger: ${escapeHtml(model.trigger)}</p>
        </div>
        <div class="review-section">
            <h3>Actors</h3>
            <p>${model.actors.map(a => escapeHtml(a)).join(', ')}</p>
        </div>
        <div class="review-section">
            <h3>Steps / Decisions</h3>
            <ol>${flowHtml}</ol>
        </div>
    `;
}

function formatPathObjReview(pathObj) {
    const parts = pathObj.steps.map(s => {
        let text = escapeHtml(s.description);
        if (s.route && s.route !== 'next') {
            text += ` <span style="color:#6366f1">&rarr; ${escapeHtml(getRouteLabel(s.route))}</span>`;
        }
        return text;
    });

    if (pathObj.decision) {
        let decHtml = `<span style="color:#f59e0b">&#x25C7;</span> ${escapeHtml(pathObj.decision.question)}`;
        decHtml += `<div style="margin-left:1em">`;
        decHtml += `<div>&#10004; Yes: ${formatPathObjReview(pathObj.decision.yesPath)}</div>`;
        decHtml += `<div>&#10008; No: ${formatPathObjReview(pathObj.decision.noPath)}</div>`;
        decHtml += `</div>`;
        if (parts.length > 0) {
            return parts.join(' &rarr; ') + ` &rarr; ${decHtml}`;
        }
        return decHtml;
    }

    if (parts.length > 0) {
        return parts.join(' &rarr; ');
    }
    return 'Not configured';
}

// ===== Generate =====
async function handleGenerate() {
    // Build the structured text that the existing /api/paste endpoint expects
    const text = buildStructuredText();
    console.log('=== STRUCTURED TEXT SENT TO BACKEND ===\n' + text + '\n=== END ===');

    try {
        showProcessing();

        const response = await fetch('/api/paste', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) {
            const err = await response.json();
            showError(err.error || 'Failed to generate diagram');
            return;
        }

        const data = await response.json();

        if (data.success) {
            currentDiagramId = data.diagram_id;
            showDiagramPreview(data.output_file);
        } else {
            showError(data.error || 'Unknown error');
        }
    } catch (error) {
        console.error('Request error:', error);
        showError(error.message || 'Connection error');
    }
}

function buildStructuredText() {
    const lines = [];
    lines.push(`Process: ${model.processName}`);
    lines.push(`Actors: ${model.actors.join(', ')}`);
    lines.push(`Trigger: ${model.trigger}`);
    lines.push('Steps:');
    let stepNum = 1;
    model.steps.forEach((s) => {
        lines.push(`${stepNum}. ${s.actor}: ${s.description}`);
        stepNum++;
    });

    // Flatten decision path steps with Yes-N / No-N numbering
    model.decisions.forEach((d) => {
        const emitPathSteps = (pathObj, prefix) => {
            let branchNum = 1;
            pathObj.steps.forEach((s, idx) => {
                let text = `${prefix}-${branchNum}. ${s.actor}: ${s.description}`;
                const isLast = idx === pathObj.steps.length - 1;
                if (s.route && s.route !== 'next') {
                    const rText = resolveRouteText(s.route, d);
                    if (rText) text += ` (routes to: ${rText})`;
                } else if (isLast && !pathObj.decision) {
                    text += ` (routes to: End process)`;
                }
                lines.push(text);
                branchNum++;
            });
        };
        emitPathSteps(d.yesPath, 'Yes');
        emitPathSteps(d.noPath, 'No');
    });

    // Include decisions — reference first step description so
    // _resolve_target can match it to the numbered step above.
    model.decisions.forEach((d) => {
        const afterStep = d.afterStepIndex !== undefined ? d.afterStepIndex + 1 : '?';
        lines.push(`Decision: ${d.question} (After step ${afterStep})`);
        if (d.yesPath.steps.length > 0) {
            lines.push(`- Yes: ${d.yesPath.steps[0].description}`);
        } else {
            lines.push(`- Yes: ${formatPathObjForExport(d.yesPath, d)}`);
        }
        if (d.noPath.steps.length > 0) {
            lines.push(`- No: ${d.noPath.steps[0].description}`);
        } else {
            lines.push(`- No: ${formatPathObjForExport(d.noPath, d)}`);
        }
    });

    return lines.join('\n');
}

function formatPathObjForExport(pathObj, parentDecision) {
    const stepTexts = pathObj.steps.map(s => {
        let text = `${s.actor}: ${s.description}`;
        if (s.route && s.route !== 'next') {
            const rText = resolveRouteText(s.route, parentDecision);
            if (rText) text += ` (routes to: ${rText})`;
        }
        return text;
    });

    if (pathObj.decision) {
        const decText = `Decision: ${pathObj.decision.question}`;
        const yesText = formatPathObjForExport(pathObj.decision.yesPath, pathObj.decision);
        const noText = formatPathObjForExport(pathObj.decision.noPath, pathObj.decision);
        const nested = `${decText} (Yes: ${yesText} | No: ${noText})`;
        if (stepTexts.length > 0) {
            return stepTexts.join(' \u2192 ') + ` \u2192 ${nested}`;
        }
        return nested;
    }

    if (stepTexts.length > 0) {
        return stepTexts.join(' \u2192 ');
    }

    // Fallback: use path-level route for legacy data
    const fallbackRoute = resolveRouteText(pathObj.route, parentDecision);
    return fallbackRoute || 'Proceed to next step';
}

function resolveRouteText(route, parentDecision) {
    if (!route || route === 'next') return '';
    if (route === 'end') return 'End process';
    if (route === 'back') return parentDecision ? `Decision: ${parentDecision.question}` : 'Back to decision';
    if (route.startsWith('step_')) {
        const idx = parseInt(route.replace('step_', ''));
        const target = model.steps[idx];
        return target ? target.description : '';
    }
    if (route.startsWith('decision_')) {
        const idx = parseInt(route.replace('decision_', ''));
        const target = model.decisions[idx];
        return target ? `Decision: ${target.question}` : '';
    }
    return '';
}

// ===== UI State Functions =====
function showProcessing() {
    $('processingModal').style.display = 'flex';
}

function closeProcessing() {
    $('processingModal').style.display = 'none';
}

function showDiagramPreview(outputFile) {
    closeProcessing();

    const preview = $('diagramPreview');
    preview.innerHTML = `
        <div style="text-align: center;">
            <p style="font-size: 2rem; margin-bottom: 1rem;">✓</p>
            <p style="color: var(--success-color); font-weight: 500; margin-bottom: 1rem;">
                Diagram generated successfully!
            </p>
            <p style="color: var(--text-light); font-size: 0.9rem;">
                File: ${escapeHtml(outputFile)}<br>
                Ready to download and open in Microsoft Visio
            </p>
        </div>
    `;

    $('diagramModal').style.display = 'flex';
}

function closeDiagramModal() {
    $('diagramModal').style.display = 'none';
}

function showError(message) {
    closeProcessing();
    $('errorMessage').textContent = message;
    $('errorModal').style.display = 'flex';
}

function closeErrorModal() {
    $('errorModal').style.display = 'none';
}

// ===== Export =====
async function handleExport() {
    if (!currentDiagramId) {
        showError('No diagram selected');
        return;
    }

    try {
        const response = await fetch(`/api/export/${encodeURIComponent(currentDiagramId)}`);

        if (!response.ok) {
            showError('Failed to download file');
            return;
        }

        const contentDisposition = response.headers.get('content-disposition');
        let filename = 'process_flow.vsdx';
        if (model.processName) {
            filename = model.processName.replace(/[^a-zA-Z0-9 _-]/g, '').trim().replace(/\s+/g, '_') + '.vsdx';
        }
        if (contentDisposition && !model.processName) {
            const matches = contentDisposition.match(/filename="(.+?)"/);
            if (matches) filename = matches[1];
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
    } catch (error) {
        console.error('Download error:', error);
        showError(error.message || 'Failed to download file');
    }
}

// ===== Start Over =====
function startOver() {
    model.processName = '';
    model.trigger = '';
    model.actors = [];
    model.steps = [];
    model.decisions = [];
    currentDiagramId = null;
    editingStepIndex = null;
    editingDecisionIndex = null;
    pathNavStack = [];

    // Clear form fields
    $('process-name').value = '';
    $('process-trigger').value = '';
    $('actor-input').value = '';
    $('step-description-input').value = '';
    $('decision-question').value = '';
    $('decision-after-select').value = '';
    $('btn-add-step').textContent = 'Add Step';
    $('btn-add-decision').textContent = 'Add Decision';
    const editStepCancel = $('btn-cancel-edit-step');
    if (editStepCancel) editStepCancel.style.display = 'none';
    const editDecCancel = $('btn-cancel-edit-decision');
    if (editDecCancel) editDecCancel.style.display = 'none';
    $('actor-list').innerHTML = '';
    $('flow-list').innerHTML = '';
    $('actor-hint').style.display = '';
    $('step-hint').style.display = '';

    // Reset path editor
    const mfv = $('main-flow-view');
    const pev = $('path-editor-view');
    if (mfv) mfv.style.display = '';
    if (pev) pev.style.display = 'none';

    closeDiagramModal();
    closeErrorModal();
    closeProcessing();

    setStep(1);
}

// ===== Utilities =====
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

console.log('✓ Wizard frontend loaded');
