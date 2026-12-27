/**
 * OptiLab - UI Controls
 * Dynamic UI panel, buttons, and sliders
 */

const COLOR_PRESETS = [
    '#ef4444', '#fb923c', '#fbbf24', '#22c55e',
    '#0ea5e9', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#e2e8f0',
];

function darkenHex(hex) {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    const d = v => Math.round(v * 0.65).toString(16).padStart(2,'0');
    return '#' + d(r) + d(g) + d(b);
}

/**
 * Snapshot the scene when the user starts interacting with a control,
 * so property edits become undoable. saveToHistory() dedupes identical
 * snapshots, so attaching to both events is safe.
 */
function makeUndoable(inp) {
    const snap = () => saveToHistory();
    inp.addEventListener('pointerdown', snap);
    inp.addEventListener('focus', snap);
    return inp;
}

/**
 * Create a labeled color picker row
 */
function makeColorRow(label, value, onChange) {
    const container = document.createElement('div');
    container.className = "mt-1";

    const row = document.createElement('div');
    row.className = "flex items-center justify-between";
    const lbl = document.createElement('label');
    lbl.className = "text-[9px] text-gray-400";
    lbl.innerText = label;
    const inp = document.createElement('input');
    inp.type = 'color';
    inp.value = value;
    inp.className = "w-8 h-5 rounded cursor-pointer border-0 bg-transparent";
    inp.style.padding = '0';
    inp.onmousedown = e => e.stopPropagation();
    inp.oninput = e => onChange(e.target.value);
    makeUndoable(inp);
    row.appendChild(lbl);
    row.appendChild(inp);
    container.appendChild(row);

    const swatches = document.createElement('div');
    swatches.className = "flex flex-wrap gap-0.5 mt-0.5";
    COLOR_PRESETS.forEach(color => {
        const swatch = document.createElement('div');
        swatch.style.cssText = `width:13px;height:13px;background:${color};border-radius:2px;cursor:pointer;border:1px solid rgba(255,255,255,0.15);flex-shrink:0`;
        swatch.title = color;
        swatch.onmousedown = e => e.stopPropagation();
        swatch.onclick = () => { saveToHistory(); inp.value = color; onChange(color); };
        swatches.appendChild(swatch);
    });
    container.appendChild(swatches);

    return container;
}

/**
 * Human-readable polarization state from a Stokes vector
 * @param {Array} stokes - [I, Q, U, V]
 * @returns {string}
 */
function describePolarization(stokes) {
    const I = stokes[0];
    if (!(I > 0)) return '—';
    const q = stokes[1] / I, u = stokes[2] / I, v = stokes[3] / I;
    if (Math.abs(v) > 0.9) return v > 0 ? 'Circular (R)' : 'Circular (L)';
    if (Math.abs(v) > 0.15) return v > 0 ? 'Elliptical (R)' : 'Elliptical (L)';
    let deg = Math.round(toDeg(0.5 * Math.atan2(u, q)));
    if (deg < 0) deg += 180;
    if (deg === 0 || deg === 180) return 'Linear H (0°)';
    if (deg === 90) return 'Linear V (90°)';
    return `Linear ${deg}°`;
}

/**
 * Get a laser's display name: custom title or "Laser N" by order
 * @param {Object} laser - Laser element
 * @returns {string}
 */
function getLaserName(laser) {
    if (laser.title) return laser.title;
    const lasers = elements.filter(e => e.type === 'laser');
    return 'Laser ' + (lasers.indexOf(laser) + 1);
}

/**
 * Update the UI panel based on current selection
 */
function updateUI() {
    const p = Array.from(selection).pop();
    const btnContainer = document.getElementById('dynamic-buttons');
    btnContainer.innerHTML = '';

    // Show/hide the Properties panel based on whether something is selected
    const hasSelection = !!p;
    const noHint = document.getElementById('no-selection-hint');
    const controlsPanel = document.getElementById('controls-panel');
    const deleteSection = document.getElementById('delete-section');
    const badge = document.getElementById('selected-type-badge');
    if (noHint) noHint.classList.toggle('hidden', hasSelection);
    if (controlsPanel) controlsPanel.classList.toggle('hidden', !hasSelection);
    if (deleteSection) deleteSection.classList.toggle('hidden', !hasSelection);
    if (badge) {
        if (hasSelection) {
            const TYPE_DISPLAY = {
                'laser': 'Laser', 'mirror': 'Mirror', 'mirror-d': 'D-Mirror',
                'splitter': 'Splitter', 'pbs': 'PBS', 'aom': 'AOM', 'lens': 'Lens',
                'hwp': 'HWP', 'qwp': 'QWP', 'dwp': 'Dual WP', 'blocker': 'Blocker', 'detector': 'Detector',
                'fiber-coupler': 'Fiber', 'amplifier': 'Amplifier', 'iris': 'Iris',
                'twinleaf': 'Twinleaf', 'cell': 'Cell', 'filter': 'Filter',
                'custom': 'Custom', 'board': 'Board', 'border': 'Border', 'measure': 'Measure', 'marker': 'Marker'
            };
            const TYPE_BADGE_CLASSES = {
                'laser':         'bg-red-900/50 border border-red-700/50 text-red-300',
                'mirror':        'bg-cyan-900/50 border border-cyan-700/50 text-cyan-300',
                'mirror-d':      'bg-cyan-900/50 border border-cyan-700/50 text-cyan-300',
                'splitter':      'bg-yellow-900/50 border border-yellow-700/50 text-yellow-300',
                'pbs':           'bg-purple-900/50 border border-purple-700/50 text-purple-300',
                'hwp':           'bg-green-900/50 border border-green-700/50 text-green-300',
                'qwp':           'bg-orange-900/50 border border-orange-700/50 text-orange-300',
                'dwp':           'bg-lime-900/50 border border-lime-700/50 text-lime-300',
                'lens':          'bg-blue-900/50 border border-blue-700/50 text-blue-300',
                'aom':           'bg-red-900/50 border border-red-700/50 text-red-300',
                'detector':      'bg-pink-900/50 border border-pink-700/50 text-pink-300',
                'fiber-coupler': 'bg-orange-900/50 border border-orange-700/50 text-orange-300',
                'amplifier':     'bg-red-900/50 border border-red-700/50 text-red-300',
                'iris':          'bg-purple-900/50 border border-purple-700/50 text-purple-300',
                'twinleaf':      'bg-gray-700/50 border border-gray-600/50 text-gray-300',
                'cell':          'bg-cyan-900/50 border border-cyan-700/50 text-cyan-300',
                'filter':        'bg-yellow-900/50 border border-yellow-700/50 text-yellow-300',
                'board':         'bg-indigo-900/50 border border-indigo-700/50 text-indigo-300',
                'border':        'bg-gray-700/50 border border-gray-600/50 text-gray-300',
            };
            badge.textContent = TYPE_DISPLAY[p.type] || p.type;
            badge.className = 'ml-auto text-[9px] px-1.5 py-0.5 rounded ' + (TYPE_BADGE_CLASSES[p.type] || 'bg-amber-900/50 border border-amber-700/50 text-amber-300');
        } else {
            badge.classList.add('hidden');
        }
    }

    const rotSection = document.getElementById('rotation-section');
    if (rotSection) rotSection.classList.toggle('hidden', !!p && p.type === 'marker');

    if (p) {
        // Rotation Slider
        let deg = Math.round(toDeg(p.rotation) % 360);
        if (deg < 0) deg += 360;
        rotationSlider.value = deg;
        rotationValueDisplay.innerText = deg + '°';

        // Laser Controls
        if (p.type === 'laser') {
            const div = document.createElement('div');
            div.className = "mt-2 border-t border-gray-600 pt-2";

            // Name row
            const nameRow = document.createElement('div');
            nameRow.className = "flex items-center justify-between mt-1";
            const nameLbl = document.createElement('label');
            nameLbl.className = "text-[9px] text-gray-400";
            nameLbl.innerText = "Name";
            const nameInp = document.createElement('input');
            nameInp.type = 'text';
            nameInp.value = p.title || '';
            nameInp.placeholder = 'Laser 1';
            nameInp.className = "w-28 bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white placeholder-gray-500";
            nameInp.onmousedown = e => e.stopPropagation();
            nameInp.oninput = e => { p.title = e.target.value; draw(); };
            makeUndoable(nameInp);
            nameRow.appendChild(nameLbl);
            nameRow.appendChild(nameInp);
            div.appendChild(nameRow);

            const label = document.createElement('label');
            label.className = "text-[9px] text-gray-400 block mb-1 mt-2";
            label.innerText = "Source Polarization";
            div.appendChild(label);

            const select = document.createElement('select');
            select.className = "w-full bg-gray-700 border border-gray-600 rounded px-1 py-1 text-[10px] text-white cursor-pointer";
            select.style.userSelect = 'auto';
            select.style.webkitUserSelect = 'auto';
            select.onmousedown = (e) => e.stopPropagation();

            select.onchange = (e) => {
                saveToHistory();
                p.polAngle = parseInt(e.target.value);
                draw();
            };

            const optH = document.createElement('option');
            optH.value = "0";
            optH.innerText = "Horizontal (0°)";
            if (p.polAngle === 0) optH.selected = true;

            const optV = document.createElement('option');
            optV.value = "90";
            optV.innerText = "Vertical (90°)";
            if ((p.polAngle ?? 90) === 90) optV.selected = true;

            select.appendChild(optH);
            select.appendChild(optV);
            div.appendChild(select);

            // Beam Color
            const colorRow = document.createElement('div');
            colorRow.className = "flex items-center justify-between mt-2";
            const colorLabel = document.createElement('label');
            colorLabel.className = "text-[9px] text-gray-400";
            colorLabel.innerText = "Beam Color";
            const colorInput = document.createElement('input');
            colorInput.type = "color";
            colorInput.value = p.beamColor || '#ff3232';
            colorInput.className = "w-8 h-5 rounded cursor-pointer border-0 bg-transparent";
            colorInput.style.padding = '0';
            colorInput.onmousedown = (e) => e.stopPropagation();
            colorInput.oninput = (e) => {
                p.beamColor = e.target.value;
                draw();
            };
            makeUndoable(colorInput);
            colorRow.appendChild(colorLabel);
            colorRow.appendChild(colorInput);
            div.appendChild(colorRow);

            // Beam Thickness
            const thickDiv = document.createElement('div');
            thickDiv.className = "mt-2";
            const thickHeader = document.createElement('div');
            thickHeader.className = "flex items-center justify-between text-[9px] text-gray-400 mb-1";
            const thickLabelSpan = document.createElement('span');
            thickLabelSpan.innerText = "Beam Thickness";
            const thickVal = document.createElement('span');
            thickVal.className = "font-mono";
            thickVal.innerText = (p.beamThickness ?? 1).toFixed(1) + '×';
            thickHeader.appendChild(thickLabelSpan);
            thickHeader.appendChild(thickVal);
            thickDiv.appendChild(thickHeader);
            const thickSlider = document.createElement('input');
            thickSlider.type = 'range';
            thickSlider.min = '0.5';
            thickSlider.max = '4';
            thickSlider.step = '0.5';
            thickSlider.value = p.beamThickness ?? 1;
            thickSlider.className = "w-full accent-red-400 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer";
            thickSlider.onmousedown = (e) => e.stopPropagation();
            makeUndoable(thickSlider);
            thickSlider.oninput = (e) => {
                p.beamThickness = parseFloat(e.target.value);
                thickVal.innerText = p.beamThickness.toFixed(1) + '×';
                draw();
            };
            thickDiv.appendChild(thickSlider);
            div.appendChild(thickDiv);

            btnContainer.appendChild(div);
        }

        // Waveplate Controls
        if (isWaveplateElement(p)) {
            const axisRow = document.createElement('div');
            axisRow.className = "flex items-center justify-between text-[10px] text-gray-300 mt-2";
            axisRow.innerHTML = `<span>Waveplate Axis</span><span class="font-mono">${formatAxisAngleDeg(getWaveplateAxisAngle(p))}°</span>`;
            btnContainer.appendChild(axisRow);

            const axisHint = document.createElement('p');
            axisHint.className = "text-[9px] text-gray-500";
            axisHint.innerText = "Use the knob above the plate to set axis.";
            btnContainer.appendChild(axisHint);

            const alignBtn = document.createElement('button');
            alignBtn.className = "w-full py-1 bg-gray-700 border border-gray-600 rounded text-[10px] text-gray-200 hover:bg-gray-600 transition cursor-pointer";
            alignBtn.innerText = "Match Axis to Body";
            alignBtn.onclick = () => {
                saveToHistory();
                p.axisAngle = clampWaveplateAngle(p.rotation || 0);
                draw();
                updateUI();
            };
            btnContainer.appendChild(alignBtn);
        }

        // Dual Waveplate Controls
        if (isDualWaveplateElement(p)) {
            const qwpRow = document.createElement('div');
            qwpRow.className = "flex items-center justify-between text-[10px] text-orange-300 mt-2";
            qwpRow.innerHTML = `<span>QWP Axis</span><span class="font-mono">${formatAxisAngleDeg(getDwpAxisAngle(p, 'qwp'))}°</span>`;
            btnContainer.appendChild(qwpRow);

            const hwpRow = document.createElement('div');
            hwpRow.className = "flex items-center justify-between text-[10px] text-green-300";
            hwpRow.innerHTML = `<span>HWP Axis</span><span class="font-mono">${formatAxisAngleDeg(getDwpAxisAngle(p, 'hwp'))}°</span>`;
            btnContainer.appendChild(hwpRow);

            const dwpHint = document.createElement('p');
            dwpHint.className = "text-[9px] text-gray-500";
            dwpHint.innerText = "Top knob sets QWP axis, bottom knob sets HWP axis. The first plate is the one light moving along the body direction meets first; light from the other side meets them in reverse.";
            btnContainer.appendChild(dwpHint);

            const orderBtn = document.createElement('button');
            orderBtn.className = "w-full py-1 bg-gray-700 border border-gray-600 rounded text-[10px] text-gray-200 hover:bg-gray-600 transition cursor-pointer";
            orderBtn.innerText = p.hwpFirst ? "Order: λ/2 → λ/4 (swap)" : "Order: λ/4 → λ/2 (swap)";
            orderBtn.onclick = () => {
                saveToHistory();
                p.hwpFirst = !p.hwpFirst;
                draw();
                updateUI();
            };
            btnContainer.appendChild(orderBtn);

            const alignQwpBtn = document.createElement('button');
            alignQwpBtn.className = "w-full py-1 bg-gray-700 border border-gray-600 rounded text-[10px] text-gray-200 hover:bg-gray-600 transition cursor-pointer";
            alignQwpBtn.innerText = "Match QWP Axis to Body";
            alignQwpBtn.onclick = () => {
                saveToHistory();
                p.qwpAxisAngle = clampWaveplateAngle(p.rotation || 0);
                draw();
                updateUI();
            };
            btnContainer.appendChild(alignQwpBtn);

            const alignHwpBtn = document.createElement('button');
            alignHwpBtn.className = "w-full py-1 bg-gray-700 border border-gray-600 rounded text-[10px] text-gray-200 hover:bg-gray-600 transition cursor-pointer";
            alignHwpBtn.innerText = "Match HWP Axis to Body";
            alignHwpBtn.onclick = () => {
                saveToHistory();
                p.hwpAxisAngle = clampWaveplateAngle(p.rotation || 0);
                draw();
                updateUI();
            };
            btnContainer.appendChild(alignHwpBtn);
        }

        if (p.type === 'splitter') {
            const bsBox = document.createElement('div');
            bsBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-1";
            const bsTitle = document.createElement('div');
            bsTitle.className = "text-[10px] uppercase text-gray-400";
            bsTitle.innerText = "Split Ratio";
            bsBox.appendChild(bsTitle);

            const row = document.createElement('div');
            row.className = "flex items-center justify-between";
            const lbl = document.createElement('span');
            lbl.className = "text-[9px] text-gray-400";
            const fmt = r => `R:T ${Math.round(r * 100)}:${100 - Math.round(r * 100)}`;
            lbl.innerText = fmt(p.bsReflect ?? 0.5);
            const input = document.createElement('input');
            input.type = 'range';
            input.min = '0';
            input.max = '1';
            input.step = '0.05';
            input.value = p.bsReflect ?? 0.5;
            input.className = "w-24 accent-yellow-400 cursor-pointer";
            input.onmousedown = e => e.stopPropagation();
            makeUndoable(input);
            input.oninput = e => {
                p.bsReflect = parseFloat(e.target.value);
                lbl.innerText = fmt(p.bsReflect);
                draw();
            };
            row.appendChild(lbl);
            row.appendChild(input);
            bsBox.appendChild(row);
            btnContainer.appendChild(bsBox);
        }

        // AOM Controls
        if (p.type === 'aom') {
            const aomBox = document.createElement('div');
            aomBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-2";

            const title = document.createElement('div');
            title.className = "text-[10px] uppercase text-gray-400";
            title.innerText = "AOM Settings";
            aomBox.appendChild(title);

            const enabled = isAomEnabled(p);
            const toggleBtn = document.createElement('button');
            toggleBtn.className = `w-full py-1 text-[10px] rounded border transition cursor-pointer ${enabled ? 'bg-green-700/50 border-green-600 text-green-100 hover:bg-green-700' : 'bg-red-900/50 border-red-600 text-red-100 hover:bg-red-900'}`;
            toggleBtn.innerText = enabled ? 'AOM ON' : 'AOM OFF';
            toggleBtn.onclick = () => {
                saveToHistory();
                p.aomEnabled = !isAomEnabled(p);
                draw();
                updateUI();
            };
            aomBox.appendChild(toggleBtn);

            const hint = document.createElement('p');
            hint.className = "text-[9px] text-gray-500";
            hint.innerText = enabled ? "Diffracts incoming beam" : "Beam passes through";
            aomBox.appendChild(hint);

            btnContainer.appendChild(aomBox);
        }

        // Filter Controls
        if (p.type === 'filter') {
            const filterBox = document.createElement('div');
            filterBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-1";

            const title = document.createElement('div');
            title.className = "text-[10px] uppercase text-gray-400 mb-1";
            title.innerText = "Laser Pass/Block";
            filterBox.appendChild(title);

            const lasers = elements.filter(e => e.type === 'laser');
            if (lasers.length === 0) {
                const empty = document.createElement('p');
                empty.className = "text-[9px] text-gray-500";
                empty.innerText = "No lasers in scene.";
                filterBox.appendChild(empty);
            } else {
                lasers.forEach(laser => {
                    const blocked = (p.blockedLasers || []).includes(laser.id);
                    const row = document.createElement('div');
                    row.className = "flex items-center justify-between";

                    const nameSpan = document.createElement('span');
                    nameSpan.className = "text-[10px] text-gray-300 truncate";
                    nameSpan.innerText = getLaserName(laser);

                    const btn = document.createElement('button');
                    btn.className = `text-[9px] px-2 py-0.5 rounded border cursor-pointer transition ${blocked ? 'bg-red-900/50 border-red-600 text-red-200 hover:bg-red-800' : 'bg-green-900/50 border-green-600 text-green-200 hover:bg-green-800'}`;
                    btn.innerText = blocked ? 'Blocked' : 'Pass';
                    btn.onclick = () => {
                        saveToHistory();
                        if (!p.blockedLasers) p.blockedLasers = [];
                        if (blocked) {
                            p.blockedLasers = p.blockedLasers.filter(id => id !== laser.id);
                        } else {
                            p.blockedLasers.push(laser.id);
                        }
                        draw();
                        updateUI();
                    };

                    row.appendChild(nameSpan);
                    row.appendChild(btn);
                    filterBox.appendChild(row);
                });
            }

            btnContainer.appendChild(filterBox);
        }

        // Lens Controls
        if (p.type === 'lens') {
            ensureLensOptics(p);
            const lensBox = document.createElement('div');
            lensBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-2";

            const title = document.createElement('div');
            title.className = "text-[10px] uppercase text-gray-400";
            title.innerText = "Lens Settings";
            lensBox.appendChild(title);

            const focalRow = document.createElement('div');
            focalRow.className = "flex items-center justify-between text-[10px] text-gray-300";
            const focalLabel = document.createElement('span');
            focalLabel.innerText = "Focal Length";
            const focalValue = document.createElement('span');
            focalValue.className = "font-mono";
            focalValue.innerText = `${Math.round(p.optics.focalLength)} mm`;
            focalRow.appendChild(focalLabel);
            focalRow.appendChild(focalValue);
            lensBox.appendChild(focalRow);

            const slider = document.createElement('input');
            slider.type = 'range';
            slider.min = GRID_PITCH_MM;
            slider.max = GRID_PITCH_MM * 40;
            slider.step = GRID_PITCH_MM / 10;
            slider.value = p.optics.focalLength;
            slider.className = "w-full accent-amber-400 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer";
            makeUndoable(slider);
            slider.oninput = (e) => {
                let val = parseFloat(e.target.value);
                if (isNaN(val)) return;
                const snapped = snapLensFocalLength(val);
                p.optics.focalLength = snapped;
                focalValue.innerText = `${Math.round(snapped)} mm`;
                slider.value = snapped;
                draw();
            };
            lensBox.appendChild(slider);

            const hint = document.createElement('p');
            hint.className = "text-[9px] text-gray-500";
            hint.innerText = "Snap: 1×grid | Shift=0.5×grid | Ctrl=0.1×grid";
            lensBox.appendChild(hint);

            btnContainer.appendChild(lensBox);
        }

        // Detector Readout
        if (p.type === 'detector') {
            const detBox = document.createElement('div');
            detBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-1";

            const title = document.createElement('div');
            title.className = "text-[10px] uppercase text-gray-400 mb-1";
            title.innerText = "Detector Readout";
            detBox.appendChild(title);

            const rays = (typeof _cachedRays !== 'undefined' && _cachedRays) ? _cachedRays : castRays();
            const perLaser = new Map();
            rays.forEach(seg => {
                if (seg.hitId !== p.id || !seg.stokes) return;
                const prev = perLaser.get(seg.laserId) || { intensity: 0, stokes: [0, 0, 0, 0] };
                prev.intensity += seg.stokes[0];
                for (let i = 0; i < 4; i++) prev.stokes[i] += seg.stokes[i];
                perLaser.set(seg.laserId, prev);
            });

            if (perLaser.size === 0) {
                const empty = document.createElement('p');
                empty.className = "text-[9px] text-gray-500";
                empty.innerText = "No beam incident.";
                detBox.appendChild(empty);
            } else {
                let total = 0;
                perLaser.forEach((reading, laserId) => {
                    total += reading.intensity;
                    const laser = elements.find(el => el.id === laserId);
                    const row = document.createElement('div');
                    row.className = "flex items-center justify-between text-[10px] text-gray-300";
                    const nameWrap = document.createElement('span');
                    nameWrap.className = "flex items-center gap-1.5 truncate";
                    const dot = document.createElement('span');
                    dot.style.cssText = `width:8px;height:8px;border-radius:2px;flex-shrink:0;background:${laser?.beamColor || '#ff4444'}`;
                    const name = document.createElement('span');
                    name.className = "truncate";
                    name.innerText = laser ? getLaserName(laser) : 'Laser';
                    nameWrap.appendChild(dot);
                    nameWrap.appendChild(name);
                    const val = document.createElement('span');
                    val.className = "font-mono text-amber-300";
                    val.innerText = `${(reading.intensity * 100).toFixed(1)}%`;
                    val.title = describePolarization(reading.stokes);
                    row.appendChild(nameWrap);
                    row.appendChild(val);
                    detBox.appendChild(row);

                    const polRow = document.createElement('div');
                    polRow.className = "text-[9px] text-gray-500 text-right";
                    polRow.innerText = describePolarization(reading.stokes);
                    detBox.appendChild(polRow);
                });

                if (perLaser.size > 1) {
                    const totalRow = document.createElement('div');
                    totalRow.className = "flex items-center justify-between text-[10px] text-gray-200 border-t border-gray-700 pt-1 mt-1";
                    totalRow.innerHTML = `<span>Total</span><span class="font-mono text-amber-200 font-bold">${(total * 100).toFixed(1)}%</span>`;
                    detBox.appendChild(totalRow);
                }
            }

            const hint = document.createElement('p');
            hint.className = "text-[9px] text-gray-600 mt-1";
            hint.innerText = "Power relative to laser source (100%).";
            detBox.appendChild(hint);

            btnContainer.appendChild(detBox);
        }

        // Iris Controls
        if (p.type === 'iris') {
            const irisBox = document.createElement('div');
            irisBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-2";

            const title = document.createElement('div');
            title.className = "text-[10px] uppercase text-gray-400";
            title.innerText = "Iris Aperture";
            irisBox.appendChild(title);

            const apRow = document.createElement('div');
            apRow.className = "flex items-center justify-between text-[10px] text-gray-300";
            const apLabel = document.createElement('span');
            apLabel.innerText = "Opening";
            const apValue = document.createElement('span');
            apValue.className = "font-mono";
            const openingMM = a => (p.width * a * 0.8).toFixed(1);
            apValue.innerText = `${openingMM(p.aperture ?? 0.5)} mm`;
            apRow.appendChild(apLabel);
            apRow.appendChild(apValue);
            irisBox.appendChild(apRow);

            const apSlider = document.createElement('input');
            apSlider.type = 'range';
            apSlider.min = '0.05';
            apSlider.max = '1';
            apSlider.step = '0.05';
            apSlider.value = p.aperture ?? 0.5;
            apSlider.className = "w-full accent-indigo-400 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer";
            apSlider.onmousedown = e => e.stopPropagation();
            makeUndoable(apSlider);
            apSlider.oninput = e => {
                p.aperture = parseFloat(e.target.value);
                apValue.innerText = `${openingMM(p.aperture)} mm`;
                draw();
            };
            irisBox.appendChild(apSlider);

            const hint = document.createElement('p');
            hint.className = "text-[9px] text-gray-500";
            hint.innerText = "Beams outside the opening are blocked.";
            irisBox.appendChild(hint);

            btnContainer.appendChild(irisBox);
        }

        // Fiber Coupler Controls
        if (p.type === 'fiber-coupler') {
            const fiberBox = document.createElement('div');
            fiberBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-2";

            const title = document.createElement('div');
            title.className = "text-[10px] uppercase text-gray-400";
            title.innerText = "Fiber Coupler";
            fiberBox.appendChild(title);

            const statusRow = document.createElement('div');
            statusRow.className = "flex items-center justify-between text-[10px] text-gray-300";
            const statusLabel = document.createElement('span');
            statusLabel.innerText = "Status";
            const statusWrapper = document.createElement('div');
            statusWrapper.className = "flex items-center gap-2";

            if (p.pairedWith && p.fiberColor) {
                const colorDot = document.createElement('span');
                colorDot.style.width = '10px';
                colorDot.style.height = '10px';
                colorDot.style.borderRadius = '50%';
                colorDot.style.backgroundColor = p.fiberColor;
                colorDot.style.display = 'inline-block';
                statusWrapper.appendChild(colorDot);
            }

            const statusValue = document.createElement('span');
            statusValue.className = "font-mono";
            if (p.pairedWith) {
                const paired = elements.find(el => el.id === p.pairedWith);
                statusValue.innerText = paired ? (paired.title || 'Paired') : 'Paired';
                statusValue.style.color = p.fiberColor || '#4ade80';
            } else {
                statusValue.innerText = 'Not paired';
                statusValue.style.color = '#fca5a5';
            }
            statusWrapper.appendChild(statusValue);
            statusRow.appendChild(statusLabel);
            statusRow.appendChild(statusWrapper);
            fiberBox.appendChild(statusRow);

            if (p.pairedWith) {
                const disconnectBtn = document.createElement('button');
                disconnectBtn.className = "w-full py-1 bg-red-900/50 border border-red-600 rounded text-[10px] text-red-100 hover:bg-red-900 cursor-pointer";
                disconnectBtn.innerText = "Disconnect";
                disconnectBtn.onclick = () => {
                    saveToHistory();
                    const paired = elements.find(el => el.id === p.pairedWith);
                    if (paired) {
                        paired.pairedWith = null;
                        paired.fiberColor = null;
                    }
                    p.pairedWith = null;
                    p.fiberColor = null;
                    draw();
                    updateUI();
                };
                fiberBox.appendChild(disconnectBtn);
            } else {
                const connectHint = document.createElement('p');
                connectHint.className = "text-[9px] text-gray-500";
                connectHint.innerText = "Click the side pin, then click another coupler's pin to connect";
                fiberBox.appendChild(connectHint);
            }

            btnContainer.appendChild(fiberBox);
        }

        // Amplifier Controls
        if (p.type === 'amplifier') {
            const ampBox = document.createElement('div');
            ampBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-2";

            const title = document.createElement('div');
            title.className = "text-[10px] uppercase text-gray-400";
            title.innerText = "Amplifier";
            ampBox.appendChild(title);

            const gainRow = document.createElement('div');
            gainRow.className = "flex items-center justify-between text-[10px] text-gray-300";
            const gainLabel = document.createElement('span');
            gainLabel.innerText = "Gain";
            const gainValue = document.createElement('span');
            gainValue.className = "font-mono";
            gainValue.innerText = `${(p.gain ?? 2).toFixed(1)}×`;
            gainRow.appendChild(gainLabel);
            gainRow.appendChild(gainValue);
            ampBox.appendChild(gainRow);

            const gainSlider = document.createElement('input');
            gainSlider.type = 'range';
            gainSlider.min = '1';
            gainSlider.max = '10';
            gainSlider.step = '0.5';
            gainSlider.value = p.gain ?? 2;
            gainSlider.className = "w-full accent-red-400 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer";
            gainSlider.onmousedown = e => e.stopPropagation();
            makeUndoable(gainSlider);
            gainSlider.oninput = e => {
                p.gain = parseFloat(e.target.value);
                gainValue.innerText = `${p.gain.toFixed(1)}×`;
                draw();
            };
            ampBox.appendChild(gainSlider);

            const statusHint = document.createElement('p');
            statusHint.className = "text-[9px] text-gray-500";
            statusHint.innerText = p.pairedWith
                ? "Amplifies the fiber input and emits from the right face."
                : "Connect a fiber coupler to the left input pin.";
            ampBox.appendChild(statusHint);

            btnContainer.appendChild(ampBox);
        }

        // Cell Polarization Rotation Controls
        if (p.type === 'cell') {
            const angleDeg = Math.round((p.cellAngle || 0) * 180 / Math.PI);
            const angleRow = document.createElement('div');
            angleRow.className = "flex items-center justify-between text-[10px] text-gray-300 mt-2";
            angleRow.innerHTML = `<span>Rotation Angle</span><span class="font-mono text-amber-300">${angleDeg}°</span>`;
            btnContainer.appendChild(angleRow);

            const hint = document.createElement('p');
            hint.className = "text-[9px] text-gray-500";
            hint.innerText = "Use the knob above the cell to set rotation.";
            btnContainer.appendChild(hint);

            const resetBtn = document.createElement('button');
            resetBtn.className = "w-full py-1 mt-1 bg-gray-700 border border-gray-600 rounded text-[10px] text-gray-200 hover:bg-gray-600 transition cursor-pointer";
            resetBtn.innerText = "Reset to 0°";
            resetBtn.onclick = () => { saveToHistory(); p.cellAngle = 0; draw(); updateUI(); };
            btnContainer.appendChild(resetBtn);
        }

        // Measurement Controls
        if (p.type === 'measure') {
            const measureBox = document.createElement('div');
            measureBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-1";

            const mTitle = document.createElement('div');
            mTitle.className = "text-[10px] uppercase text-gray-400 mb-1";
            mTitle.innerText = "Measurement";
            measureBox.appendChild(mTitle);

            const dist = p.width;
            const label = dist >= 1000
                ? `${(dist / 1000).toFixed(3)} m`
                : dist >= 100
                    ? `${dist.toFixed(1)} mm`
                    : `${dist.toFixed(2)} mm`;

            const distRow = document.createElement('div');
            distRow.className = "flex items-center justify-between text-[10px]";
            distRow.innerHTML = `<span class="text-gray-400">Distance</span><span class="font-mono text-amber-300 text-[11px] font-bold">${label}</span>`;
            measureBox.appendChild(distRow);

            const hint = document.createElement('p');
            hint.className = "text-[9px] text-gray-500 mt-1";
            hint.innerText = "Move freely. Delete to remove.";
            measureBox.appendChild(hint);

            btnContainer.appendChild(measureBox);
        }

        // Number Marker Controls
        if (p.type === 'marker') {
            const markerBox = document.createElement('div');
            markerBox.className = "mt-2 space-y-1.5";

            const numRow = document.createElement('div');
            numRow.className = "flex items-center justify-between";
            const numLbl = document.createElement('label');
            numLbl.className = "text-[10px] text-gray-400";
            numLbl.innerText = "Number";
            const numInp = document.createElement('input');
            numInp.type = 'number';
            numInp.min = '0';
            numInp.step = '1';
            numInp.value = p.markerNumber;
            numInp.className = "w-16 bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white";
            numInp.onmousedown = e => e.stopPropagation();
            numInp.onchange = () => {
                const v = parseInt(numInp.value, 10);
                if (isNaN(v) || v < 0) { numInp.value = p.markerNumber; return; }
                saveToHistory();
                p.markerNumber = v;
                draw();
            };
            numRow.appendChild(numLbl);
            numRow.appendChild(numInp);
            markerBox.appendChild(numRow);

            const colRow = document.createElement('div');
            colRow.className = "flex items-center justify-between";
            const colLbl = document.createElement('label');
            colLbl.className = "text-[10px] text-gray-400";
            colLbl.innerText = "Color";
            const colInp = document.createElement('input');
            colInp.type = 'color';
            colInp.value = p.markerColor;
            colInp.className = "w-16 h-5 bg-transparent border border-gray-600 rounded cursor-pointer";
            colInp.onmousedown = e => e.stopPropagation();
            colInp.onfocus = () => saveToHistory();
            colInp.oninput = () => { p.markerColor = colInp.value; draw(); };
            colRow.appendChild(colLbl);
            colRow.appendChild(colInp);
            markerBox.appendChild(colRow);

            const hint = document.createElement('p');
            hint.className = "text-[9px] text-gray-500";
            hint.innerText = "Drag to move freely. Delete to remove.";
            markerBox.appendChild(hint);

            btnContainer.appendChild(markerBox);
        }

        // Custom Component Controls
        if (p.type === 'custom') {
            const customBox = document.createElement('div');
            customBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-1";

            const sectionTitle = document.createElement('div');
            sectionTitle.className = "text-[10px] uppercase text-gray-400 mb-1";
            sectionTitle.innerText = "Custom Component";
            customBox.appendChild(sectionTitle);

            // Shape selector
            const shapeRow = document.createElement('div');
            shapeRow.className = "flex items-center justify-between";
            const shapeLabel = document.createElement('label');
            shapeLabel.className = "text-[9px] text-gray-400";
            shapeLabel.innerText = "Shape";
            const shapeSelect = document.createElement('select');
            shapeSelect.className = "bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white cursor-pointer";
            shapeSelect.onmousedown = e => e.stopPropagation();
            ['rectangle', 'circle', 'triangle', 'diamond', 'cylinder'].forEach(s => {
                const opt = document.createElement('option');
                opt.value = s;
                opt.innerText = s.charAt(0).toUpperCase() + s.slice(1);
                if ((p.customShape || 'rectangle') === s) opt.selected = true;
                shapeSelect.appendChild(opt);
            });
            shapeSelect.onchange = e => { saveToHistory(); p.customShape = e.target.value; draw(); };
            shapeRow.appendChild(shapeLabel);
            shapeRow.appendChild(shapeSelect);
            customBox.appendChild(shapeRow);

            // Optical behavior selector (passive marker vs active optics)
            const BEHAVIOR_OPTIONS = [
                ['none', 'None (visual only)'],
                ['blocker', 'Beam Blocker'],
                ['mirror', 'Mirror (two-sided)'],
                ['splitter', 'Splitter (50/50)'],
                ['polarizer', 'Polarizer'],
                ['attenuator', 'Attenuator'],
            ];
            const BEHAVIOR_HINTS = {
                'none': 'Decoration only — beams pass through.',
                'blocker': 'Absorbs any beam that hits it.',
                'mirror': 'Reflects beams off the horizontal center line.',
                'splitter': 'Splits beams 50/50 on the diagonal.',
                'polarizer': 'Linear polarizer along the vertical line.',
                'attenuator': 'Dims beams crossing the vertical line.',
            };
            const behaviorRow = document.createElement('div');
            behaviorRow.className = "flex items-center justify-between mt-1";
            const behaviorLabel = document.createElement('label');
            behaviorLabel.className = "text-[9px] text-gray-400";
            behaviorLabel.innerText = "Optics";
            const behaviorSelect = document.createElement('select');
            behaviorSelect.className = "bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white cursor-pointer";
            behaviorSelect.onmousedown = e => e.stopPropagation();
            BEHAVIOR_OPTIONS.forEach(([v, t]) => {
                const opt = document.createElement('option');
                opt.value = v;
                opt.innerText = t;
                if ((p.customBehavior || 'none') === v) opt.selected = true;
                behaviorSelect.appendChild(opt);
            });
            behaviorSelect.onchange = e => { saveToHistory(); p.customBehavior = e.target.value; draw(); updateUI(); };
            behaviorRow.appendChild(behaviorLabel);
            behaviorRow.appendChild(behaviorSelect);
            customBox.appendChild(behaviorRow);

            const behaviorHint = document.createElement('p');
            behaviorHint.className = "text-[9px] text-gray-500";
            behaviorHint.innerText = BEHAVIOR_HINTS[p.customBehavior || 'none'] || '';
            customBox.appendChild(behaviorHint);

            if ((p.customBehavior || 'none') === 'attenuator') {
                const transRow = document.createElement('div');
                transRow.className = "flex items-center justify-between mt-1";
                const transLbl = document.createElement('span');
                transLbl.className = "text-[9px] text-gray-400";
                const transVal = Math.round((p.customTransmission ?? 0.5) * 100);
                transLbl.innerText = `Transmission ${transVal}%`;
                const transInput = document.createElement('input');
                transInput.type = 'range';
                transInput.min = '0';
                transInput.max = '1';
                transInput.step = '0.05';
                transInput.value = p.customTransmission ?? 0.5;
                transInput.className = "w-20 accent-blue-400 cursor-pointer";
                transInput.onmousedown = e => e.stopPropagation();
                makeUndoable(transInput);
                transInput.oninput = e => {
                    p.customTransmission = parseFloat(e.target.value);
                    transLbl.innerText = `Transmission ${Math.round(p.customTransmission * 100)}%`;
                    draw();
                };
                transRow.appendChild(transLbl);
                transRow.appendChild(transInput);
                customBox.appendChild(transRow);
            }

            if ((p.customBehavior || 'none') === 'polarizer') {
                const polRow = document.createElement('div');
                polRow.className = "flex items-center justify-between mt-1";
                const polLbl = document.createElement('span');
                polLbl.className = "text-[9px] text-gray-400";
                polLbl.innerText = "Axis (° from body)";
                const polInput = document.createElement('input');
                polInput.type = 'number';
                polInput.min = '-90';
                polInput.max = '90';
                polInput.step = '5';
                polInput.value = Math.round(p.customPolAngle || 0);
                polInput.className = "w-14 bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white";
                polInput.onmousedown = e => e.stopPropagation();
                makeUndoable(polInput);
                polInput.oninput = e => {
                    const v = parseFloat(e.target.value);
                    if (isFinite(v)) { p.customPolAngle = v; draw(); }
                };
                polRow.appendChild(polLbl);
                polRow.appendChild(polInput);
                customBox.appendChild(polRow);
            }

            // Size inputs
            const sizeRow = document.createElement('div');
            sizeRow.className = "flex items-center gap-1 mt-1";
            const wLabel = document.createElement('span');
            wLabel.className = "text-[9px] text-gray-400";
            wLabel.innerText = "W";
            const wInput = document.createElement('input');
            wInput.type = 'number';
            wInput.min = '5'; wInput.max = '200';
            wInput.value = Math.round(p.width);
            wInput.className = "w-14 bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white";
            wInput.onmousedown = e => e.stopPropagation();
            makeUndoable(wInput);
            wInput.oninput = e => { const v = parseInt(e.target.value); if (v > 0) { p.width = v; draw(); } };
            const hLabel = document.createElement('span');
            hLabel.className = "text-[9px] text-gray-400";
            hLabel.innerText = "H";
            const hInput = document.createElement('input');
            hInput.type = 'number';
            hInput.min = '5'; hInput.max = '200';
            hInput.value = Math.round(p.height);
            hInput.className = "w-14 bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white";
            hInput.onmousedown = e => e.stopPropagation();
            makeUndoable(hInput);
            hInput.oninput = e => { const v = parseInt(e.target.value); if (v > 0) { p.height = v; draw(); } };
            sizeRow.appendChild(wLabel); sizeRow.appendChild(wInput);
            sizeRow.appendChild(hLabel); sizeRow.appendChild(hInput);
            customBox.appendChild(sizeRow);

            const opacityRow = document.createElement('div');
            opacityRow.className = "flex items-center justify-between mt-1";
            const opacityLbl = document.createElement('span');
            opacityLbl.className = "text-[9px] text-gray-400";
            opacityLbl.innerText = "Opacity";
            const opacityInput = document.createElement('input');
            opacityInput.type = 'range';
            opacityInput.min = '0';
            opacityInput.max = '1';
            opacityInput.step = '0.05';
            opacityInput.value = p.customOpacity ?? 1;
            opacityInput.className = "w-20 accent-blue-400 cursor-pointer";
            opacityInput.onmousedown = e => e.stopPropagation();
            makeUndoable(opacityInput);
            opacityInput.oninput = e => { p.customOpacity = parseFloat(e.target.value); draw(); };
            opacityRow.appendChild(opacityLbl);
            opacityRow.appendChild(opacityInput);
            customBox.appendChild(opacityRow);

            // Colors
            customBox.appendChild(makeColorRow('Fill', p.customColor || '#3b82f6', v => {
                p.customColor = v;
                if (!p.customNoBorder) {
                    p.customBorderColor = darkenHex(p.customColor);
                    const borderInput = document.getElementById('customBorderColorInput');
                    if (borderInput) borderInput.value = p.customBorderColor;
                }
                draw();
            }));

            const borderColorRow = makeColorRow('Border', p.customBorderColor || '#93c5fd', v => { p.customBorderColor = v; draw(); });
            borderColorRow.querySelector('input[type="color"]').id = 'customBorderColorInput';
            customBox.appendChild(borderColorRow);

            const noBorderRow = document.createElement('div');
            noBorderRow.className = 'flex items-center gap-2 text-xs text-gray-300 mt-1';
            noBorderRow.innerHTML = `<input type="checkbox" id="noBorderCheck" ${p.customNoBorder ? 'checked' : ''}> <label for="noBorderCheck">No border</label>`;
            noBorderRow.onmousedown = e => e.stopPropagation();
            noBorderRow.querySelector('input').onchange = e => {
                saveToHistory();
                p.customNoBorder = e.target.checked;
                if (!p.customNoBorder) p.customBorderColor = darkenHex(p.customColor);
                draw(); updateUI();
            };
            customBox.appendChild(noBorderRow);

            // Text inside shape
            const textRow = document.createElement('div');
            textRow.className = "mt-1";
            const textLbl = document.createElement('label');
            textLbl.className = "text-[9px] text-gray-400 block mb-0.5";
            textLbl.innerText = "Shape Text";
            const textInp = document.createElement('input');
            textInp.type = 'text';
            textInp.value = p.customText || '';
            textInp.placeholder = 'Text inside shape';
            textInp.className = "w-full bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white placeholder-gray-500";
            textInp.onmousedown = e => e.stopPropagation();
            makeUndoable(textInp);
            textInp.oninput = e => { p.customText = e.target.value; draw(); };
            textRow.appendChild(textLbl);
            textRow.appendChild(textInp);
            customBox.appendChild(textRow);

            customBox.appendChild(makeColorRow('Text Color', p.customTextColor || '#ffffff', v => { p.customTextColor = v; draw(); }));

            // Font size + bold
            const fontRow = document.createElement('div');
            fontRow.className = "flex items-center justify-between mt-1";
            const fsLbl = document.createElement('span');
            fsLbl.className = "text-[9px] text-gray-400";
            fsLbl.innerText = "Font";
            const fsControls = document.createElement('div');
            fsControls.className = "flex items-center gap-1";
            const fsInput = document.createElement('input');
            fsInput.type = 'number';
            fsInput.min = '6'; fsInput.max = '24';
            fsInput.value = p.customFontSize || 10;
            fsInput.className = "w-12 bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white";
            fsInput.onmousedown = e => e.stopPropagation();
            makeUndoable(fsInput);
            fsInput.oninput = e => { const v = parseInt(e.target.value); if (v > 0) { p.customFontSize = v; draw(); } };
            const boldChk = document.createElement('input');
            boldChk.type = 'checkbox';
            boldChk.checked = !!p.customFontBold;
            boldChk.title = 'Bold';
            boldChk.className = "accent-blue-400 cursor-pointer";
            boldChk.onmousedown = e => e.stopPropagation();
            boldChk.onchange = e => { saveToHistory(); p.customFontBold = e.target.checked; draw(); };
            const boldLbl = document.createElement('span');
            boldLbl.className = "text-[9px] text-gray-400 font-bold";
            boldLbl.innerText = "B";
            fsControls.appendChild(fsInput);
            fsControls.appendChild(boldChk);
            fsControls.appendChild(boldLbl);
            fontRow.appendChild(fsLbl);
            fontRow.appendChild(fsControls);
            customBox.appendChild(fontRow);

            // Save to Library button
            const saveLibBtn = document.createElement('button');
            saveLibBtn.className = "w-full py-1 mt-2 bg-indigo-700/50 border border-indigo-600 rounded text-[10px] text-indigo-100 hover:bg-indigo-700 cursor-pointer transition";
            saveLibBtn.innerText = "Save to Library";
            saveLibBtn.onclick = () => saveCustomComponentToLibrary(p);
            customBox.appendChild(saveLibBtn);

            btnContainer.appendChild(customBox);
        }

        // Border/Area Controls
        if (p.type === 'border') {
            const borderBox = document.createElement('div');
            borderBox.className = "mt-2 border-t border-gray-600 pt-2 space-y-1";

            const sectionTitle = document.createElement('div');
            sectionTitle.className = "text-[10px] uppercase text-gray-400 mb-1";
            sectionTitle.innerText = "Border / Area";
            borderBox.appendChild(sectionTitle);

            // Shape selector (not shown for polygon - it's fixed)
            if (p.borderShape !== 'polygon') {
                const shapeRow = document.createElement('div');
                shapeRow.className = "flex items-center justify-between";
                const shapeLabel = document.createElement('label');
                shapeLabel.className = "text-[9px] text-gray-400";
                shapeLabel.innerText = "Shape";
                const shapeSelect = document.createElement('select');
                shapeSelect.className = "bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white cursor-pointer";
                shapeSelect.onmousedown = e => e.stopPropagation();
                ['rect', 'line'].forEach(s => {
                    const opt = document.createElement('option');
                    opt.value = s;
                    opt.innerText = s === 'rect' ? 'Rectangle' : 'Line';
                    if ((p.borderShape || 'rect') === s) opt.selected = true;
                    shapeSelect.appendChild(opt);
                });
                shapeSelect.onchange = e => { saveToHistory(); p.borderShape = e.target.value; draw(); };
                shapeRow.appendChild(shapeLabel);
                shapeRow.appendChild(shapeSelect);
                borderBox.appendChild(shapeRow);
            } else {
                const polyLabel = document.createElement('div');
                polyLabel.className = "text-[9px] text-teal-400";
                polyLabel.innerText = "Shape: Polygon";
                borderBox.appendChild(polyLabel);
            }

            // Size inputs (not shown for polygon borders)
            if (p.borderShape !== 'polygon') {
                const sizeRow = document.createElement('div');
                sizeRow.className = "flex items-center gap-1 mt-1";
                const wLabel = document.createElement('span');
                wLabel.className = "text-[9px] text-gray-400";
                wLabel.innerText = "W";
                const wInput = document.createElement('input');
                wInput.type = 'number';
                wInput.min = '10';
                wInput.value = Math.round(p.width);
                wInput.className = "w-14 bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white";
                wInput.onmousedown = e => e.stopPropagation();
                wInput.oninput = e => { const v = parseInt(e.target.value); if (v >= 10) { saveToHistory(); p.width = v; draw(); } };
                const hLabel = document.createElement('span');
                hLabel.className = "text-[9px] text-gray-400";
                hLabel.innerText = "H";
                const hInput = document.createElement('input');
                hInput.type = 'number';
                hInput.min = '10';
                hInput.value = Math.round(p.height);
                hInput.className = "w-14 bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white";
                hInput.onmousedown = e => e.stopPropagation();
                hInput.oninput = e => { const v = parseInt(e.target.value); if (v >= 10) { saveToHistory(); p.height = v; draw(); } };
                sizeRow.appendChild(wLabel); sizeRow.appendChild(wInput);
                sizeRow.appendChild(hLabel); sizeRow.appendChild(hInput);
                borderBox.appendChild(sizeRow);
            }

            // Fill opacity (for rect and polygon)
            if ((p.borderShape || 'rect') === 'rect' || p.borderShape === 'polygon') {
                const opacityRow = document.createElement('div');
                opacityRow.className = "flex items-center justify-between mt-1";
                const opacityLbl = document.createElement('span');
                opacityLbl.className = "text-[9px] text-gray-400";
                opacityLbl.innerText = "Fill Opacity";
                const opacityInput = document.createElement('input');
                opacityInput.type = 'range';
                opacityInput.min = '0'; opacityInput.max = '1'; opacityInput.step = '0.05';
                opacityInput.value = typeof p.borderFillOpacity === 'number' ? p.borderFillOpacity : 0.2;
                opacityInput.className = "w-20 accent-blue-400 cursor-pointer";
                opacityInput.onmousedown = e => e.stopPropagation();
                opacityInput.oninput = e => { p.borderFillOpacity = parseFloat(e.target.value); draw(); };
                opacityRow.appendChild(opacityLbl);
                opacityRow.appendChild(opacityInput);
                borderBox.appendChild(opacityRow);

                borderBox.appendChild(makeColorRow('Fill Color', p.borderFillColor || '#1e3a5f', v => { p.borderFillColor = v; draw(); }));
            }

            borderBox.appendChild(makeColorRow('Border Color', p.borderColor || '#4a5568', v => { p.borderColor = v; draw(); }));

            // Line style
            const lineStyleRow = document.createElement('div');
            lineStyleRow.className = "flex items-center justify-between mt-1";
            const lineStyleLbl = document.createElement('span');
            lineStyleLbl.className = "text-[9px] text-gray-400";
            lineStyleLbl.innerText = "Line Style";
            const lineStyleSel = document.createElement('select');
            lineStyleSel.className = "bg-gray-700 border border-gray-600 rounded px-1 py-0.5 text-[10px] text-white cursor-pointer";
            lineStyleSel.onmousedown = e => e.stopPropagation();
            ['solid', 'dashed', 'dotted'].forEach(s => {
                const opt = document.createElement('option');
                opt.value = s;
                opt.innerText = s.charAt(0).toUpperCase() + s.slice(1);
                if ((p.borderLineStyle || 'dashed') === s) opt.selected = true;
                lineStyleSel.appendChild(opt);
            });
            lineStyleSel.onchange = e => { p.borderLineStyle = e.target.value; draw(); };
            lineStyleRow.appendChild(lineStyleLbl);
            lineStyleRow.appendChild(lineStyleSel);
            borderBox.appendChild(lineStyleRow);

            // Line width
            const lineWidthRow = document.createElement('div');
            lineWidthRow.className = "flex items-center justify-between mt-1";
            const lineWidthLbl = document.createElement('span');
            lineWidthLbl.className = "text-[9px] text-gray-400";
            lineWidthLbl.innerText = "Line Width";
            const lineWidthInput = document.createElement('input');
            lineWidthInput.type = 'range';
            lineWidthInput.min = '1'; lineWidthInput.max = '8'; lineWidthInput.step = '0.5';
            lineWidthInput.value = typeof p.borderLineWidth === 'number' ? p.borderLineWidth : 2;
            lineWidthInput.className = "w-20 accent-blue-400 cursor-pointer";
            lineWidthInput.onmousedown = e => e.stopPropagation();
            lineWidthInput.oninput = e => { p.borderLineWidth = parseFloat(e.target.value); draw(); };
            lineWidthRow.appendChild(lineWidthLbl);
            lineWidthRow.appendChild(lineWidthInput);
            borderBox.appendChild(lineWidthRow);

            btnContainer.appendChild(borderBox);
        }

        // Future Plan Toggle
        if (p.type !== 'board' && p.type !== 'border') {
            const fpRow = document.createElement('div');
            fpRow.className = 'flex items-center gap-2 mb-1';
            const fpCb = document.createElement('input');
            fpCb.type = 'checkbox';
            fpCb.checked = !!p.isFuturePlan;
            fpCb.className = 'w-3.5 h-3.5 accent-purple-500 cursor-pointer';
            fpCb.onchange = () => {
                saveToHistory();
                selection.forEach(el => {
                    if (el.type !== 'board' && el.type !== 'border') {
                        el.isFuturePlan = fpCb.checked;
                    }
                });
                updateUI();
                draw();
            };
            const fpLabel = document.createElement('label');
            fpLabel.textContent = 'Future Plan';
            fpLabel.className = 'text-[10px] text-gray-400 cursor-pointer select-none';
            fpLabel.onclick = () => { fpCb.checked = !fpCb.checked; fpCb.onchange(); };
            fpRow.appendChild(fpCb);
            fpRow.appendChild(fpLabel);
            btnContainer.appendChild(fpRow);
        }

        // Move to Back button (for all non-board, non-measure elements)
        if (p.type !== 'board' && p.type !== 'measure' && p.type !== 'marker') {
            const backBtn = document.createElement('button');
            backBtn.className = "w-full py-1 text-[10px] rounded border transition mb-1 cursor-pointer bg-gray-800/50 border-gray-600 text-gray-300 hover:bg-gray-700";
            backBtn.innerText = "Move to Back";
            backBtn.onclick = () => { window.moveToBack(p); };
            btnContainer.appendChild(backBtn);
        }

        // Board Controls
        if (p.type === 'board') {
            const lockBtn = document.createElement('button');
            lockBtn.className = `w-full py-1 text-[10px] rounded border transition mb-1 cursor-pointer ${p.locked ? 'bg-red-900/50 border-red-600 text-red-100' : 'bg-green-900/50 border-green-600 text-green-100'}`;
            lockBtn.innerText = p.locked ? 'Unlock Board' : 'Lock Board';
            lockBtn.onclick = window.toggleBoardLock;
            btnContainer.appendChild(lockBtn);

            if (!p.locked) {
                const rotBtn = document.createElement('button');
                rotBtn.className = "w-full py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] rounded border border-indigo-500 transition mb-1 cursor-pointer";
                rotBtn.innerText = "Rotate 90°";
                rotBtn.onclick = () => rotateBoard(p);
                btnContainer.appendChild(rotBtn);
            }

            const imgLabel = document.createElement('label');
            imgLabel.htmlFor = 'imgUpload';
            imgLabel.className = "block w-full py-1 bg-blue-700/50 border border-blue-600 rounded text-[10px] text-blue-100 text-center cursor-pointer mb-1 hover:bg-blue-700 select-none";
            imgLabel.innerText = "Upload Reference";
            btnContainer.appendChild(imgLabel);

            if (p.imgData) {
                const calibBtn = document.createElement('button');
                calibBtn.className = "w-full py-1 bg-yellow-600/50 border border-yellow-500 rounded text-[10px] text-yellow-100 mb-1 hover:bg-yellow-600 cursor-pointer mt-1";
                calibBtn.innerText = "Calibrate Image";
                calibBtn.onclick = window.startCalibration;
                btnContainer.appendChild(calibBtn);

                const slideDiv = document.createElement('div');
                slideDiv.className = "mt-1";
                slideDiv.innerHTML = `<label class="text-[9px] text-gray-400 block">Opacity</label><input type="range" min="0" max="1" step="0.1" value="${p.imgConfig.opacity}" class="w-full accent-blue-500 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer" onpointerdown="window.saveToHistory()" oninput="window.updateOpacity(this.value)">`;
                btnContainer.appendChild(slideDiv);

                const togBtn = document.createElement('button');
                togBtn.className = "w-full py-1 bg-gray-700 border border-gray-600 rounded text-[10px] text-gray-300 mb-1 hover:bg-gray-600 mt-1 cursor-pointer";
                togBtn.innerText = p.imgConfig.visible ? "Hide Image" : "Show Image";
                togBtn.onclick = window.toggleImage;
                btnContainer.appendChild(togBtn);

                const rmBtn = document.createElement('button');
                rmBtn.className = "w-full py-1 bg-red-900/30 border border-red-800 rounded text-[10px] text-red-300 mb-1 hover:bg-red-900 cursor-pointer";
                rmBtn.innerText = "Remove Image";
                rmBtn.onclick = window.removeImage;
                btnContainer.appendChild(rmBtn);
            }
        }
    }
}

/**
 * Toggle the keyboard-shortcut cheatsheet overlay (bound to '?')
 */
function toggleShortcutOverlay() {
    const existing = document.getElementById('shortcut-overlay');
    if (existing) { existing.remove(); return; }

    const SHORTCUTS = [
        ['Navigation', [
            ['Space + Drag / Middle Drag', 'Pan the view'],
            ['Scroll Wheel', 'Zoom at cursor'],
        ]],
        ['Editing', [
            ['Ctrl/⌘ + Z / Shift+Z', 'Undo / Redo'],
            ['Ctrl/⌘ + C / V', 'Copy / Paste at cursor'],
            ['Ctrl/⌘ + D / Ctrl + Drag', 'Duplicate selection'],
            ['Ctrl/⌘ + A', 'Select all components'],
            ['Delete / Backspace', 'Delete selection'],
            ['Escape', 'Cancel drag / deselect'],
            ['Double-click', 'Rename element'],
        ]],
        ['Movement', [
            ['Arrow Keys', 'Nudge by grid (Shift: ½ grid, Ctrl: 1 mm)'],
            ['Drag + Shift', 'Free movement (no snap)'],
            ['Drag + Ctrl', 'Snap to half grid'],
            ['M', 'Grab selection at cursor'],
        ]],
        ['Rotation & Optics', [
            ['R / T', 'Rotate 90° / 45° (Shift: reverse)'],
            ['S', 'Smart-align to nearest beam'],
            ['Q', 'Cycle alignment target (mirrors)'],
            ['X / Y', 'Flip horizontal / vertical'],
            ['H / V', 'Laser polarization H / V'],
            ['O', 'Toggle AOM on/off'],
            ['Drag knob above element', 'Set waveplate/cell/polarizer axis'],
        ]],
        ['File', [
            ['Ctrl/⌘ + S', 'Save to browser'],
            ['Ctrl/⌘ + Shift + S', 'Export JSON file'],
        ]],
    ];

    const overlay = document.createElement('div');
    overlay.id = 'shortcut-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.72);display:flex;align-items:center;justify-content:center;z-index:1000;';
    overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };

    const modal = document.createElement('div');
    modal.className = 'bg-gray-900 border border-gray-700 rounded-xl shadow-2xl flex flex-col';
    modal.style.cssText = 'width:min(560px,95vw);max-height:85vh;overflow-y:auto;';

    const header = document.createElement('div');
    header.className = 'flex items-center justify-between px-4 py-3 border-b border-gray-700 sticky top-0 bg-gray-900';
    header.innerHTML = '<h2 class="text-sm font-bold text-white">Keyboard Shortcuts</h2>';
    const closeBtn = document.createElement('button');
    closeBtn.style.cssText = 'color:#9ca3af;font-size:1.25rem;line-height:1;cursor:pointer;background:none;border:none;';
    closeBtn.textContent = '×';
    closeBtn.onclick = () => overlay.remove();
    header.appendChild(closeBtn);
    modal.appendChild(header);

    const body = document.createElement('div');
    body.className = 'px-4 py-3';
    SHORTCUTS.forEach(([section, rows]) => {
        const h = document.createElement('div');
        h.className = 'text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-3 mb-1 first:mt-0';
        h.textContent = section;
        body.appendChild(h);
        rows.forEach(([key, desc]) => {
            const row = document.createElement('div');
            row.className = 'flex items-center justify-between py-0.5 text-[11px]';
            const k = document.createElement('span');
            k.className = 'font-mono text-amber-300';
            k.textContent = key;
            const d = document.createElement('span');
            d.className = 'text-gray-400 text-right ml-4';
            d.textContent = desc;
            row.appendChild(k);
            row.appendChild(d);
            body.appendChild(row);
        });
    });
    modal.appendChild(body);

    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

/**
 * Toggle board lock state
 */
function toggleBoardLock() {
    const p = Array.from(selection).pop();
    if (p && p.type === 'board') {
        saveToHistory();
        p.locked = !p.locked;
        updateUI();
        draw();
    }
}

/**
 * Toggle image visibility
 */
function toggleImage() {
    const p = Array.from(selection).pop();
    if (p && p.type === 'board') {
        saveToHistory();
        p.imgConfig.visible = !p.imgConfig.visible;
        draw();
        updateUI();
    }
}

/**
 * Remove background image
 */
function removeImage() {
    const p = Array.from(selection).pop();
    if (p && p.type === 'board') {
        saveToHistory();
        p.imgData = null;
        p.imgSrc = null;
        draw();
        updateUI();
    }
}

/**
 * Update image opacity
 * @param {number} val - Opacity value (0-1)
 */
function updateOpacity(val) {
    const p = Array.from(selection).pop();
    if (p && p.type === 'board') {
        p.imgConfig.opacity = parseFloat(val);
        draw();
    }
}

/**
 * Rotate board by 90 degrees
 * @param {Object} board - Board element
 */
function rotateBoard(board) {
    if (!board || board.type !== 'board' || board.locked) return;

    saveToHistory();
    const newW = board.height;
    const newH = board.width;

    if (checkBoardOverlap(board, board.x, board.y, newW, newH)) {
        alert("Cannot rotate: Collision with another board.");
        return;
    }

    const children = elements.filter(el =>
        el !== board && el.type !== 'board' &&
        getParentBoard(el) === board
    );

    children.forEach(child => {
        const dx = child.x - board.x;
        const dy = child.y - board.y;
        const newDx = -dy;
        const newDy = dx;
        child.x = board.x + newDx;
        child.y = board.y + newDy;
        child.rotation += Math.PI / 2;
    });

    board.width = newW;
    board.height = newH;

    // After rotation, snap edges to be between grid points (at multiples of GRID_PITCH_MM)
    const leftEdge = board.x - board.width / 2;
    const snappedLeft = Math.round(leftEdge / GRID_PITCH_MM) * GRID_PITCH_MM;
    board.x = snappedLeft + board.width / 2;
    
    const topEdge = board.y - board.height / 2;
    const snappedTop = Math.round(topEdge / GRID_PITCH_MM) * GRID_PITCH_MM;
    board.y = snappedTop + board.height / 2;

    if (board.imgData) {
        // Rotate the image with the board contents: turn the offset 90° and
        // rotate the content itself (swapping w/h would distort, not rotate)
        const ix = board.imgConfig.x;
        const iy = board.imgConfig.y;
        board.imgConfig.x = -iy;
        board.imgConfig.y = ix;
        board.imgConfig.rotation = (board.imgConfig.rotation || 0) + Math.PI / 2;
    }

    draw();
}

/**
 * Trigger image upload dialog
 */
function triggerImageUpload() {
    imgUploadInput.click();
}

/**
 * Handle image upload
 * @param {HTMLInputElement} input - File input element
 */
function handleImageUpload(input) {
    const f = input.files[0];
    if (!f) return;
    const p = Array.from(selection).pop();
    if (!p || p.type !== 'board') return;

    const r = new FileReader();
    r.onload = (e) => {
        const i = new Image();
        i.onload = () => {
            saveToHistory();
            p.imgData = i;
            p.imgSrc = e.target.result;
            const a = i.height / i.width;
            p.imgConfig.w = p.width;
            p.imgConfig.h = p.width * a;
            p.imgConfig.x = 0;
            p.imgConfig.y = 0;
            draw();
            updateUI();
        };
        i.src = e.target.result;
    };
    r.readAsDataURL(f);
    input.value = '';
}

/**
 * Try to auto-align element to nearest beam
 * @param {Object} element - Element to align
 */
function tryAutoAlign(element) {
    const idx = elements.indexOf(element);
    if (idx > -1) elements.splice(idx, 1);
    const rays = castRays();
    if (idx > -1) elements.splice(idx, 0, element);

    let candidates = [];
    let minDistance = 30;

    rays.forEach(ray => {
        const APx = element.x - ray.x1;
        const APy = element.y - ray.y1;
        const C = ray.x2 - ray.x1;
        const D = ray.y2 - ray.y1;
        const len_sq = C * C + D * D;
        let t = -1;
        if (len_sq !== 0) t = (APx * C + APy * D) / len_sq;

        let closestX, closestY;
        if (t < 0) { closestX = ray.x1; closestY = ray.y1; }
        else if (t > 1) { closestX = ray.x2; closestY = ray.y2; }
        else { closestX = ray.x1 + t * C; closestY = ray.y1 + t * D; }

        const dist = Math.sqrt((element.x - closestX) ** 2 + (element.y - closestY) ** 2);

        if (dist < minDistance) {
            candidates.push({ ray: ray, dist: dist });
        }
    });

    candidates.sort((a, b) => a.dist - b.dist);
    hasCycleOptions = candidates.length > 1;

    if (candidates.length > 0) {
        const selected = candidates[alignPreference % candidates.length].ray;
        const bestMatch = selected;

        const rdx = bestMatch.x2 - bestMatch.x1;
        const rdy = bestMatch.y2 - bestMatch.y1;
        const len = Math.sqrt(rdx * rdx + rdy * rdy);
        const inc = { x: rdx / len, y: rdy / len };

        if (['mirror', 'mirror-d'].includes(element.type)) {
            const cardinals = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
            let bestRot = element.rotation;
            let bestDiff = Infinity;

            cardinals.forEach(target => {
                let nx = target.x - inc.x;
                let ny = target.y - inc.y;
                const nl = Math.sqrt(nx * nx + ny * ny);

                if (nl > 0.001) {
                    nx /= nl;
                    ny /= nl;
                    if (dot({ x: nx, y: ny }, inc) < 0.05) {
                        let ang = Math.atan2(nx, -ny);
                        while (ang - element.rotation > Math.PI) ang -= 2 * Math.PI;
                        while (ang - element.rotation < -Math.PI) ang += 2 * Math.PI;
                        const diff = Math.abs(ang - element.rotation);
                        if (diff < bestDiff) { bestDiff = diff; bestRot = ang; }
                    }
                }
            });

            if (bestDiff < Infinity) {
                element.rotation = bestRot;
            }
        } else if (element.type === 'filter') {
            const beamAngle = Math.atan2(inc.y, inc.x);
            element.rotation = Math.round(beamAngle / (Math.PI / 2)) * (Math.PI / 2);
        } else if (['splitter', 'pbs', 'aom', 'hwp', 'qwp', 'dwp', 'detector', 'blocker'].includes(element.type)) {
            element.rotation = Math.round(element.rotation / (Math.PI / 2)) * (Math.PI / 2);
        } else if (element.type === 'fiber-coupler' && !element.pairedWith) {
            element.rotation = Math.atan2(inc.y, inc.x) + Math.PI;
        }
    } else {
        hasCycleOptions = false;
    }
}

/**
 * Cycle through snap rotation options
 * @param {Object} el - Element to rotate
 * @param {Object} inc - Incoming ray direction
 */
function cycleSnapRotation(el, inc) {
    const len = Math.sqrt(inc.x * inc.x + inc.y * inc.y);
    const I = { x: inc.x / len, y: inc.y / len };
    const validAngles = [];

    if (['mirror', 'mirror-d', 'splitter', 'pbs'].includes(el.type)) {
        const cardinals = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
        cardinals.forEach(T => {
            const dotTI = dot(T, I);
            if (el.type.includes('mirror') && Math.abs(dotTI) > 0.99) return;
            let nx = T.x - I.x;
            let ny = T.y - I.y;
            const nlen = Math.sqrt(nx * nx + ny * ny);
            if (nlen > 0.001) {
                nx /= nlen;
                ny /= nlen;
                const angle = Math.atan2(nx, -ny);
                validAngles.push(angle);
                if (!el.type.includes('mirror')) {
                    validAngles.push(angle + Math.PI);
                }
            }
            if (!el.type.includes('mirror')) {
                const angI = Math.atan2(I.y, I.x);
                validAngles.push(angI + Math.PI / 2);
                validAngles.push(angI - Math.PI / 2);
                validAngles.push(angI + Math.PI / 4);
                validAngles.push(angI - Math.PI / 4);
            }
        });
    } else if (el.type === 'fiber-coupler') {
        const angI = Math.atan2(I.y, I.x);
        validAngles.push(angI + Math.PI);
    } else {
        const angI = Math.atan2(I.y, I.x);
        validAngles.push(angI + Math.PI / 2);
        validAngles.push(angI - Math.PI / 2);
    }

    const unique = [];
    validAngles.forEach(a => {
        let n = a % (2 * Math.PI);
        if (n < 0) n += 2 * Math.PI;
        if (!unique.some(u => Math.abs(u - n) < 0.01)) unique.push(n);
    });
    unique.sort((a, b) => a - b);

    if (unique.length === 0) return;

    let curr = el.rotation % (2 * Math.PI);
    if (curr < 0) curr += 2 * Math.PI;
    let next = unique.find(a => a > curr + 0.01);
    if (next === undefined) next = unique[0];

    el.rotation = next;
    updateUI();
}

/**
 * Add a new board to the scene
 * Sets up pending board creation - board will be placed on next mouse click
 */
function addBoard() {
    let wVal = parseFloat(document.getElementById('boardW').value) || 600;
    let hVal = parseFloat(document.getElementById('boardH').value) || 450;
    const t = document.getElementById('boardTitle').value || 'Board';

    let w = boardUnitIsInches ? wVal * 25.4 : wVal;
    let h = boardUnitIsInches ? hVal * 25.4 : hVal;

    // Round width and height to nearest multiple of grid size
    w = Math.round(w / GRID_PITCH_MM) * GRID_PITCH_MM;
    h = Math.round(h / GRID_PITCH_MM) * GRID_PITCH_MM;

    // Store pending board parameters - will be created on next mouse click
    pendingBoard = { width: w, height: h, title: t };

    // Change cursor to indicate board placement mode
    canvas.style.cursor = 'crosshair';
    draw();
}

function toggleBoardUnit() {
    const wInput = document.getElementById('boardW');
    const hInput = document.getElementById('boardH');
    const btn = document.getElementById('boardUnitToggle');
    const wMm = boardUnitIsInches ? parseFloat(wInput.value) * 25.4 : parseFloat(wInput.value);
    const hMm = boardUnitIsInches ? parseFloat(hInput.value) * 25.4 : parseFloat(hInput.value);
    boardUnitIsInches = !boardUnitIsInches;
    if (boardUnitIsInches) {
        wInput.value = (Math.round(wMm / 25.4)).toFixed(0);
        hInput.value = (Math.round(hMm / 25.4)).toFixed(0);
        wInput.step = '0.25';
        hInput.step = '0.25';
        btn.textContent = 'in';
    } else {
        wInput.value = Math.round(wMm);
        hInput.value = Math.round(hMm);
        wInput.step = '25';
        hInput.step = '25';
        btn.textContent = 'mm';
    }
}

/**
 * Update board size inputs from select
 */
function updateBoardInputs() {
    const s = document.getElementById('boardSizeSelect');
    if (s.value !== 'custom') {
        const [w, h] = s.value.split('x');
        if (boardUnitIsInches) {
            document.getElementById('boardW').value = (Math.round(parseInt(w) / 25.4)).toFixed(0);
            document.getElementById('boardH').value = (Math.round(parseInt(h) / 25.4)).toFixed(0);
        } else {
            document.getElementById('boardW').value = w;
            document.getElementById('boardH').value = h;
        }
    }
}

/**
 * Duplicate the selected components in place (offset by one grid pitch)
 */
function duplicateSelected() {
    const items = Array.from(selection).filter(el => el.type !== 'board');
    if (items.length === 0) return;
    saveToHistory();
    const clones = items.map(src => {
        const clone = rehydrateElement(JSON.parse(JSON.stringify(src)));
        clone.id = Date.now() + Math.random();
        clone.x += GRID_PITCH_MM;
        clone.y += GRID_PITCH_MM;
        // Fiber pairings are 1:1 - the copy starts unconnected
        if (clone.pairedWith) {
            clone.pairedWith = null;
            clone.fiberColor = null;
        }
        return clone;
    });
    elements.push(...clones);
    selection.clear();
    clones.forEach(c => selection.add(c));
    updateUI();
    draw();
}

/**
 * Rotate all selected components 90° clockwise (around their own centers)
 */
function rotateSelected90() {
    const items = Array.from(selection).filter(el => el.type !== 'board' && !el.locked);
    if (items.length === 0) return;
    saveToHistory();
    items.forEach(el => { el.rotation += Math.PI / 2; });
    updateUI();
    draw();
}

/**
 * Delete selected elements
 */
function deleteSelected() {
    if (selection.size > 0) {
        saveToHistory();
        // Before deleting, disconnect any paired fiber connections
        selection.forEach(el => {
            if ((el.type === 'fiber-coupler' || el.type === 'amplifier') && el.pairedWith) {
                const paired = elements.find(p => p.id === el.pairedWith);
                if (paired) {
                    paired.pairedWith = null;
                    paired.fiberColor = null;
                }
            }
        });
        
        elements = elements.filter(e => !selection.has(e));
        selection.clear();
        updateUI();
        draw();
    }
}

/**
 * Clear all elements
 */
function clearAll() {
    saveToHistory();
    elements = [];
    selection.clear();
    updateUI();
    draw();
}

/**
 * Create a new empty bench with just the main board
 */
function newBench() {
    if (confirm('Create a new empty bench? This will clear all current elements.')) {
        saveToHistory();
        elements = [];
        selection.clear();
        
        // Create default board
        const center = screenToWorld(canvas.width / 2, canvas.height / 2);
        const boardW = 300;
        const boardH = 450;
        // Snap board center so edges are between grid points (at multiples of GRID_PITCH_MM)
        const leftEdge = center.x - boardW / 2;
        const snappedLeft = Math.round(leftEdge / GRID_PITCH_MM) * GRID_PITCH_MM;
        const nx = snappedLeft + boardW / 2;
        
        const topEdge = center.y - boardH / 2;
        const snappedTop = Math.round(topEdge / GRID_PITCH_MM) * GRID_PITCH_MM;
        const ny = snappedTop + boardH / 2;
        
        const b = new Element('board', nx, ny, boardW, boardH, 'Main Board');
        elements.push(b);
        
        updateUI();
        draw();
    }
}

/**
 * Reset view to fit table
 */
function resetView() {
    view.scale = 0.5;
    view.x = (canvas.width - tableConfig.widthMM * PIXELS_PER_MM * view.scale) / 2;
    view.y = (canvas.height - tableConfig.heightMM * PIXELS_PER_MM * view.scale) / 2;
    if (debugInfo) debugInfo.innerText = `Scale: ${Math.round(view.scale * 100)}%`;
    draw();
}

/**
 * Update table size (placeholder)
 */
function updateTableSize() {
    draw();
}

/**
 * Toggle polarization visualization
 * @param {boolean} checked - Whether checkbox is checked
 */
function togglePolarization(checked) {
    showPolarization = checked;
    draw();
}

/**
 * Toggle intensity visualization
 * @param {boolean} checked - Whether checkbox is checked
 */
function toggleIntensity(checked) {
    showIntensity = checked;
    draw();
}


