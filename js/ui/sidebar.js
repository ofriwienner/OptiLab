/**
 * OptiLab - Sidebar Interactions
 * Component drag-and-drop from sidebar
 */

/**
 * Start dragging a component from sidebar
 * @param {Event} e - Mouse event
 * @param {string} type - Component type
 */
function startSidebarDrag(e, type) {
    e.preventDefault();
    saveToHistory();
    const r = canvas.getBoundingClientRect();
    const p = screenToWorld(e.clientX - r.left, e.clientY - r.top);
    let nx = p.x;
    let ny = p.y;

    // Board-Relative Snapping
    if (!shiftPressed && !ctrlPressed) {
        const snap = snapComponentPoint(nx, ny);
        nx = snap.x;
        ny = snap.y;
    }

    const el = new Element(type, nx, ny);
    elements.push(el);
    selection.clear();
    selection.add(el);
    isDragging = true;
    dragOffsets.clear();
    dragOffsets.set(el, { dx: 0, dy: 0 });
    updateUI();
    draw();
}

/**
 * Filter the sidebar component grid by label text
 * @param {string} query - Filter text
 */
function filterToolGrid(query) {
    const grid = document.getElementById('tools-grid');
    if (!grid) return;
    const q = query.trim().toLowerCase();
    grid.querySelectorAll('.tool-item').forEach(item => {
        const label = item.textContent.trim().toLowerCase();
        item.style.display = (!q || label.includes(q)) ? '' : 'none';
    });
}

/**
 * Allow drop on canvas (drag-over handler)
 * @param {Event} e - Drag event
 */
function allowDrop(e) {
    e.preventDefault();
}

/**
 * Handle drop on canvas
 * @param {Event} e - Drop event
 */
function handleDrop(e) {
    e.preventDefault();
}

/**
 * Copy selected elements to clipboard
 */
function copySelected() {
    if (selection.size === 0) return;

    // Expand: if a board is selected, include all its children
    const expandedSet = new Set(selection);
    selection.forEach(el => {
        if (el.type === 'board') {
            elements.forEach(child => {
                if (child.type !== 'board' && getParentBoard(child) === el) {
                    expandedSet.add(child);
                }
            });
        }
    });

    clipboard = Array.from(expandedSet).map(el => {
        const data = {
            type: el.type,
            x: el.x,
            y: el.y,
            width: el.width,
            height: el.height,
            rotation: el.rotation,
            title: el.title || '',
            isFlipped: el.isFlipped || false,
            locked: el.locked || false,
            imgConfig: el.imgConfig || null
        };

        if (isWaveplateElement(el) && typeof el.axisAngle === 'number') {
            data.axisAngle = el.axisAngle;
        }
        if (isDualWaveplateElement(el)) {
            if (typeof el.qwpAxisAngle === 'number') data.qwpAxisAngle = el.qwpAxisAngle;
            if (typeof el.hwpAxisAngle === 'number') data.hwpAxisAngle = el.hwpAxisAngle;
        }
        if (el.type === 'aom' && typeof el.aomEnabled === 'boolean') {
            data.aomEnabled = el.aomEnabled;
        }
        if (el.type === 'splitter' && typeof el.bsReflect === 'number') {
            data.bsReflect = el.bsReflect;
        }
        if (el.type === 'lens' && el.optics) {
            data.optics = { focalLength: el.optics.focalLength };
        }
        if (el.type === 'laser') {
            if (typeof el.polAngle === 'number') data.polAngle = el.polAngle;
            if (el.beamColor) data.beamColor = el.beamColor;
            if (typeof el.beamThickness === 'number') data.beamThickness = el.beamThickness;
        }
        if (el.type === 'filter' && Array.isArray(el.blockedLasers)) {
            data.blockedLasers = el.blockedLasers;
        }
        if (el.type === 'iris' && typeof el.aperture === 'number') {
            data.aperture = el.aperture;
        }
        if (el.type === 'amplifier' && typeof el.gain === 'number') {
            data.gain = el.gain;
        }
        if (el.type === 'cell' && typeof el.cellAngle === 'number') {
            data.cellAngle = el.cellAngle;
        }
        if (el.type === 'custom') {
            data.customShape = el.customShape;
            data.customColor = el.customColor;
            data.customBorderColor = el.customBorderColor;
            data.customText = el.customText;
            data.customTextColor = el.customTextColor;
            data.customFontSize = el.customFontSize;
            data.customFontBold = el.customFontBold;
            data.customNoBorder = !!el.customNoBorder;
            if (typeof el.customOpacity === 'number') data.customOpacity = el.customOpacity;
            if (el.customBehavior) data.customBehavior = el.customBehavior;
            if (typeof el.customTransmission === 'number') data.customTransmission = el.customTransmission;
            if (typeof el.customPolAngle === 'number') data.customPolAngle = el.customPolAngle;
        }
        if (el.type === 'board' && el.imgSrc) {
            data.imgSrc = el.imgSrc;
        }
        if (el.type === 'border') {
            data.borderShape = el.borderShape;
            data.borderColor = el.borderColor;
            data.borderFillColor = el.borderFillColor;
            if (typeof el.borderFillOpacity === 'number') data.borderFillOpacity = el.borderFillOpacity;
            data.borderLineStyle = el.borderLineStyle;
            if (typeof el.borderLineWidth === 'number') data.borderLineWidth = el.borderLineWidth;
        }

        return data;
    });

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(JSON.stringify({ __optilab: 1, elements: clipboard })).catch(() => {});
    }
}

/**
 * Move element to just above the last board (lowest z-order among components)
 * @param {Object} el - Element to move to back
 */
function moveToBack(el) {
    saveToHistory();
    const idx = elements.indexOf(el);
    if (idx === -1) return;
    elements.splice(idx, 1);
    // Insert just after the last board
    let insertIdx = 0;
    for (let i = 0; i < elements.length; i++) {
        if (elements[i].type === 'board') insertIdx = i + 1;
    }
    elements.splice(insertIdx, 0, el);
    selection.clear();
    draw();
    updateUI();
}

/**
 * Paste elements from clipboard
 */
async function pasteElements() {
    let pasteData = clipboard;

    if (navigator.clipboard && navigator.clipboard.readText) {
        try {
            const text = await navigator.clipboard.readText();
            const parsed = JSON.parse(text);
            if (parsed && parsed.__optilab === 1 && Array.isArray(parsed.elements) && parsed.elements.length > 0) {
                pasteData = parsed.elements;
            }
        } catch (e) {
            // Clipboard read failed or text was not optilab data — fall back to in-memory
        }
    }

    if (!pasteData || pasteData.length === 0) return;

    clipboard = pasteData;

    saveToHistory();
    let centerX = 0, centerY = 0;
    pasteData.forEach(data => {
        centerX += data.x;
        centerY += data.y;
    });
    centerX /= pasteData.length;
    centerY /= pasteData.length;

    const mouseWorld = lastMousePos.x > 0 && lastMousePos.y > 0
        ? screenToWorld(lastMousePos.x, lastMousePos.y)
        : screenToWorld(canvas.width / 2, canvas.height / 2);

    const pasteX = mouseWorld.x;
    const pasteY = mouseWorld.y;

    selection.clear();
    const pastedElements = [];
    const relativeOffsets = [];

    pasteData.forEach(data => {
        const relX = data.x - centerX;
        const relY = data.y - centerY;
        relativeOffsets.push({ x: relX, y: relY });

        const el = new Element(data.type, pasteX + relX, pasteY + relY, data.width, data.height, data.title);
        el.id = Date.now() + Math.random();
        el.rotation = data.rotation;
        el.isFlipped = data.isFlipped || false;
        el.locked = data.locked || false;
        if (data.imgConfig) el.imgConfig = data.imgConfig;

        if (isWaveplateElement(el) && typeof data.axisAngle === 'number') {
            el.axisAngle = data.axisAngle;
        }
        if (isDualWaveplateElement(el)) {
            if (typeof data.qwpAxisAngle === 'number') el.qwpAxisAngle = data.qwpAxisAngle;
            if (typeof data.hwpAxisAngle === 'number') el.hwpAxisAngle = data.hwpAxisAngle;
        }
        if (el.type === 'aom' && typeof data.aomEnabled === 'boolean') {
            el.aomEnabled = data.aomEnabled;
        }
        if (el.type === 'splitter' && typeof data.bsReflect === 'number') {
            el.bsReflect = data.bsReflect;
        }
        if (el.type === 'lens' && data.optics) {
            el.optics = { focalLength: data.optics.focalLength };
        }
        if (el.type === 'laser') {
            if (typeof data.polAngle === 'number') el.polAngle = data.polAngle;
            if (data.beamColor) el.beamColor = data.beamColor;
            if (typeof data.beamThickness === 'number') el.beamThickness = data.beamThickness;
        }
        if (el.type === 'filter' && Array.isArray(data.blockedLasers)) {
            el.blockedLasers = data.blockedLasers;
        }
        if (el.type === 'iris' && typeof data.aperture === 'number') {
            el.aperture = data.aperture;
        }
        if (el.type === 'amplifier' && typeof data.gain === 'number') {
            el.gain = data.gain;
        }
        if (el.type === 'cell' && typeof data.cellAngle === 'number') {
            el.cellAngle = data.cellAngle;
        }
        if (el.type === 'custom') {
            if (data.customShape) el.customShape = data.customShape;
            if (data.customColor) el.customColor = data.customColor;
            if (data.customBorderColor) el.customBorderColor = data.customBorderColor;
            el.customText = data.customText || '';
            if (data.customTextColor) el.customTextColor = data.customTextColor;
            if (typeof data.customFontSize === 'number') el.customFontSize = data.customFontSize;
            if (typeof data.customFontBold === 'boolean') el.customFontBold = data.customFontBold;
            el.customNoBorder = !!data.customNoBorder;
            if (typeof data.customOpacity === 'number') el.customOpacity = data.customOpacity;
            if (typeof data.customBehavior === 'string') el.customBehavior = data.customBehavior;
            if (typeof data.customTransmission === 'number') el.customTransmission = data.customTransmission;
            if (typeof data.customPolAngle === 'number') el.customPolAngle = data.customPolAngle;
            el.width = data.width;
            el.height = data.height;
        }
        if (el.type === 'border') {
            if (data.borderShape) el.borderShape = data.borderShape;
            if (data.borderColor) el.borderColor = data.borderColor;
            if (data.borderFillColor) el.borderFillColor = data.borderFillColor;
            if (typeof data.borderFillOpacity === 'number') el.borderFillOpacity = data.borderFillOpacity;
            if (data.borderLineStyle) el.borderLineStyle = data.borderLineStyle;
            if (typeof data.borderLineWidth === 'number') el.borderLineWidth = data.borderLineWidth;
            el.width = data.width;
            el.height = data.height;
        }
        if (el.type === 'board' && typeof data.imgSrc === 'string' && data.imgSrc) {
            el.imgSrc = data.imgSrc;
            const img = new Image();
            img.onload = () => { el.imgData = img; draw(); };
            img.src = data.imgSrc;
        }

        elements.push(el);
        pastedElements.push(el);
    });

    pastedElements.forEach(el => selection.add(el));

    isDragging = true;
    dragOffsets.clear();

    pastedElements.forEach((el, idx) => {
        const rel = relativeOffsets[idx];
        dragOffsets.set(el, {
            dx: el.x - pasteX,
            dy: el.y - pasteY
        });
    });

    updateUI();
    draw();
}

// ── Custom Component Library UI ───────────────────────────────────────────────

/**
 * Draw a mini preview of a custom component template onto a canvas context
 */
function drawCustomPreview(pctx, template) {
    const cw = 32, ch = 32;
    const w = cw - 6;
    const h = ch - 6;
    const shape = template.customShape || 'rectangle';

    pctx.save();
    pctx.translate(cw / 2, ch / 2);
    pctx.fillStyle = template.customColor || '#3b82f6';
    pctx.strokeStyle = template.customBorderColor || '#93c5fd';
    pctx.lineWidth = 1.5;

    pctx.beginPath();
    if (shape === 'circle') {
        pctx.arc(0, 0, Math.min(w, h) / 2, 0, Math.PI * 2);
    } else if (shape === 'triangle') {
        pctx.moveTo(0, -h / 2);
        pctx.lineTo(w / 2, h / 2);
        pctx.lineTo(-w / 2, h / 2);
        pctx.closePath();
    } else if (shape === 'diamond') {
        pctx.moveTo(0, -h / 2);
        pctx.lineTo(w / 2, 0);
        pctx.lineTo(0, h / 2);
        pctx.lineTo(-w / 2, 0);
        pctx.closePath();
    } else {
        pctx.rect(-w / 2, -h / 2, w, h);
    }
    pctx.globalAlpha = template.customOpacity ?? 1;
    pctx.fill();
    pctx.globalAlpha = 1;
    pctx.stroke();

    const text = template.customText || '';
    if (text) {
        const bold = template.customFontBold ? 'bold ' : '';
        const fs = Math.min(template.customFontSize || 10, 9);
        pctx.fillStyle = template.customTextColor || '#ffffff';
        pctx.font = `${bold}${fs}px sans-serif`;
        pctx.textAlign = 'center';
        pctx.textBaseline = 'middle';
        pctx.fillText(text.substring(0, 5), 0, 0);
    }

    // Optical behavior marker (matches on-canvas indicator colors)
    const behavior = template.customBehavior || 'none';
    if (behavior !== 'none') {
        const BEHAVIOR_COLORS = {
            'blocker': '#f87171', 'mirror': '#22d3ee', 'splitter': '#facc15',
            'polarizer': '#4ade80', 'attenuator': '#94a3b8'
        };
        pctx.strokeStyle = BEHAVIOR_COLORS[behavior] || '#ffffff';
        pctx.lineWidth = 1.5;
        pctx.beginPath();
        if (behavior === 'mirror') { pctx.moveTo(-w / 2, 0); pctx.lineTo(w / 2, 0); }
        else if (behavior === 'splitter') { pctx.moveTo(-w / 2, -h / 2); pctx.lineTo(w / 2, h / 2); }
        else if (behavior === 'blocker') { pctx.rect(-w / 2, -h / 2, w, h); }
        else { pctx.moveTo(0, -h / 2); pctx.lineTo(0, h / 2); }
        pctx.stroke();
    }
    pctx.restore();
}

/**
 * Render the custom component library grid in the sidebar
 */
function renderCustomLibrary() {
    const container = document.getElementById('custom-components-list');
    if (!container) return;
    container.innerHTML = '';

    if (customComponentLibrary.length === 0) {
        const empty = document.createElement('p');
        empty.className = "text-[9px] text-gray-500 text-center py-2";
        empty.innerText = "No saved components yet. Create a Custom component and click 'Save to Library'.";
        container.appendChild(empty);
        return;
    }

    const grid = document.createElement('div');
    grid.className = "grid grid-cols-3 gap-1.5";

    customComponentLibrary.forEach(template => {
        const item = document.createElement('div');
        item.className = "tool-item flex flex-col items-center p-1.5 bg-gray-800/50 rounded-lg border border-gray-700/50 text-[9px] hover:border-blue-500/50 cursor-grab";
        item.style.position = 'relative';

        const previewCanvas = document.createElement('canvas');
        previewCanvas.width = 32;
        previewCanvas.height = 32;
        drawCustomPreview(previewCanvas.getContext('2d'), template);
        item.appendChild(previewCanvas);

        const nameSpan = document.createElement('span');
        nameSpan.className = "mt-0.5 text-gray-300 w-full text-center";
        nameSpan.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:58px;';
        nameSpan.innerText = template.name || 'Custom';
        item.appendChild(nameSpan);

        const delBtn = document.createElement('button');
        delBtn.innerText = '×';
        delBtn.title = 'Delete from library';
        delBtn.style.cssText = 'position:absolute;top:2px;right:2px;width:14px;height:14px;background:rgba(185,28,28,0.85);border-radius:3px;font-size:13px;line-height:1;color:white;display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:0;transition:opacity 0.15s;border:none;padding:0;';
        delBtn.onmousedown = e => { e.stopPropagation(); deleteCustomComponent(template.id); };
        item.appendChild(delBtn);

        item.addEventListener('mouseenter', () => { delBtn.style.opacity = '1'; });
        item.addEventListener('mouseleave', () => { delBtn.style.opacity = '0'; });
        item.onmousedown = e => { if (e.target !== delBtn) startCustomComponentDrag(e, template); };

        grid.appendChild(item);
    });

    container.appendChild(grid);
}

/**
 * Drag a saved custom component template onto the canvas
 */
function startCustomComponentDrag(e, template) {
    e.preventDefault();
    saveToHistory();
    const r = canvas.getBoundingClientRect();
    const p = screenToWorld(e.clientX - r.left, e.clientY - r.top);
    let nx = p.x;
    let ny = p.y;

    if (!shiftPressed && !ctrlPressed) {
        const snap = snapComponentPoint(nx, ny);
        nx = snap.x;
        ny = snap.y;
    }

    const el = new Element('custom', nx, ny, template.width || 30, template.height || 30, template.name || '');
    el.width = template.width || 30;
    el.height = template.height || 30;
    el.customShape = template.customShape || 'rectangle';
    el.customColor = template.customColor || '#3b82f6';
    el.customBorderColor = template.customBorderColor || '#93c5fd';
    el.customText = template.customText || '';
    el.customTextColor = template.customTextColor || '#ffffff';
    el.customFontSize = template.customFontSize || 10;
    el.customFontBold = !!template.customFontBold;
    el.customNoBorder = !!template.customNoBorder;
    el.customOpacity = template.customOpacity ?? 1;
    el.customBehavior = template.customBehavior || 'none';
    el.customTransmission = template.customTransmission ?? 0.5;
    el.customPolAngle = template.customPolAngle ?? 0;

    elements.push(el);
    selection.clear();
    selection.add(el);
    isDragging = true;
    dragOffsets.clear();
    dragOffsets.set(el, { dx: 0, dy: 0 });
    updateUI();
    draw();
}


