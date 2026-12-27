/**
 * OptiLab - Element Class Definition
 * Core element class for all optical components
 */

class Element {
    constructor(type, xMM, yMM, w, h, title) {
        this.id = Date.now() + Math.random();
        this.type = type;
        this.x = xMM;
        this.y = yMM;
        this.rotation = 0;
        this.title = title || '';
        this.width = w || 40;
        this.height = h || 40;
        this.isFlipped = false;
        this.locked = false;
        this.imgData = null;
        this.imgConfig = { visible: true, opacity: 0.5, x: 0, y: 0, w: 0, h: 0 };
        this.axisAngle = null;
        this.optics = null;
        this.isFuturePlan = false;
        if (type !== 'board') this.setupType(type);
    }

    /**
     * Configure element properties based on type
     * @param {string} type - Element type
     */
    setupType(type) {
        switch (type) {
            case 'laser':
                this.width = 50;
                this.height = 25;
                this.beamColor = getNextLaserBeamColor();
                break;
            case 'mirror':
                this.width = 40;
                this.height = 5;
                this.rotation = toRad(-45);
                break;
            case 'mirror-d':
                this.width = 40;
                this.height = 5;
                this.rotation = toRad(-90);
                break;
            case 'splitter':
                this.width = 30;
                this.height = 30;
                this.rotation = 0;
                break;
            case 'pbs':
                this.width = 30;
                this.height = 30;
                this.rotation = 0;
                break;
            case 'aom':
                this.width = 40;
                this.height = 20;
                this.rotation = 0;
                break;
            case 'lens':
                this.width = 15;
                this.height = 40;
                this.rotation = 0;
                this.optics = { focalLength: GRID_PITCH_MM * 5 };
                break;
            case 'blocker':
                this.width = 25;
                this.height = 25;
                break;
            case 'detector':
                this.width = 30;
                this.height = 30;
                this.rotation = 0;
                break;
            case 'hwp':
            case 'qwp':
                this.width = 5;
                this.height = 30;
                this.axisAngle = clampWaveplateAngle(toRad(45));
                break;
            case 'dwp':
                this.width = 5;
                this.height = 30;
                this.qwpAxisAngle = clampWaveplateAngle(toRad(45));
                this.hwpAxisAngle = clampWaveplateAngle(toRad(45));
                this.hwpFirst = false;
                break;
            case 'fiber-coupler':
                this.width = 25;
                this.height = 25;
                this.pairedWith = null;
                this.fiberColor = null;
                break;
            case 'amplifier':
                this.width = 50;
                this.height = 30;
                this.pairedWith = null;  // ID of connected fiber coupler
                this.fiberColor = null;  // Color when connected
                this.gain = 2.0;         // Amplification factor
                break;
            case 'iris':
                this.width = 30;
                this.height = 30;
                this.aperture = 0.5;     // Aperture ratio (0-1), visual only for now
                break;
            case 'twinleaf':
                this.width = 245;
                this.height = 325;
                break;
            case 'cell':
                this.width = GRID_PITCH_MM;
                this.height = GRID_PITCH_MM;
                this.cellAngle = 0;
                break;
            case 'filter':
                this.width = 5;
                this.height = 30;
                this.rotation = 0;
                this.blockedLasers = [];
                break;
            case 'measure':
                this.width = 50;
                this.height = 1;
                this.rotation = 0;
                break;
            case 'marker':
                this.width = 1;
                this.height = 1;
                this.markerNumber = 1;
                this.markerColor = '#f0541e';
                break;
            case 'custom':
                this.width = 30;
                this.height = 30;
                this.customShape = 'rectangle';
                this.customColor = '#3b82f6';
                this.customBorderColor = '#265490';
                this.customText = '';
                this.customTextColor = '#ffffff';
                this.customFontSize = 10;
                this.customFontBold = false;
                this.customOpacity = 1.0;
                this.customNoBorder = false;
                this.customBehavior = 'none';
                this.customTransmission = 0.5;
                this.customPolAngle = 0;
                break;
            case 'border':
                this.width = 200;
                this.height = 150;
                this.borderShape = 'rect';
                this.borderColor = '#4a5568';
                this.borderFillColor = '#1e3a5f';
                this.borderFillOpacity = 0.2;
                this.borderLineStyle = 'dashed';
                this.borderLineWidth = 2;
                break;
        }
    }

    /**
     * Serialize for JSON.stringify — drops the live Image object (kept as
     * imgSrc data URL) so history snapshots and saves round-trip cleanly.
     * @returns {Object} Plain serializable data
     */
    toJSON() {
        const data = { ...this };
        delete data.imgData;
        return data;
    }

    /**
     * Get rotation handle position in local coordinates
     * @returns {Object} Handle position
     */
    getHandlePosition() {
        let dist = this.width / 2 + 15;
        if (this.type === 'mirror-d') dist = this.width + 15;
        return rotatePoint({ x: dist, y: 0 }, this.rotation);
    }

    /**
     * Get flip button position in local coordinates
     * @returns {Object} Button position
     */
    getFlipButtonPosition() {
        const dist = this.width / 2 + 15;
        return rotatePoint({ x: dist, y: 15 }, this.rotation);
    }

    /**
     * Get resize handle position (for boards)
     * @returns {Object} Handle position
     */
    getResizeHandlePosition() {
        return { x: this.width / 2, y: this.height / 2 };
    }

    /**
     * Get move handle position (for boards)
     * @returns {Object} Handle position
     */
    getMoveHandlePosition() {
        return { x: -this.width / 2, y: -this.height / 2 };
    }

    /**
     * Get snap button position
     * @returns {Object} Button position
     */
    getSnapButtonPosition() {
        const dist = this.width / 2 + 15;
        return rotatePoint({ x: dist, y: -15 }, this.rotation);
    }

    /**
     * Get waveplate axis knob position in world coordinates
     * @returns {Object} Knob position
     */
    getAxisKnobWorldPosition() {
        const local = { x: 0, y: -this.height / 2 - WAVEPLATE_KNOB_OFFSET_MM };
        const rotated = rotatePoint(local, this.rotation);
        return { x: this.x + rotated.x, y: this.y + rotated.y };
    }

    /**
     * Get a dual-waveplate axis knob position (above its own plate) in local coordinates
     * @param {string} which - 'qwp' or 'hwp'
     * @returns {Object} Knob position
     */
    getDwpKnobLocal(which) {
        const side = (which === 'hwp') === !!this.hwpFirst ? -1 : 1;
        return {
            x: side * (WAVEPLATE_KNOB_RADIUS_MM + 1.5),
            y: -this.height / 2 - WAVEPLATE_KNOB_OFFSET_MM
        };
    }

    getQwpKnobWorldPosition() {
        const rotated = rotatePoint(this.getDwpKnobLocal('qwp'), this.rotation);
        return { x: this.x + rotated.x, y: this.y + rotated.y };
    }

    getHwpKnobWorldPosition() {
        const rotated = rotatePoint(this.getDwpKnobLocal('hwp'), this.rotation);
        return { x: this.x + rotated.x, y: this.y + rotated.y };
    }

    /**
     * Get collision/interaction segments for ray tracing
     * @returns {Array} Array of segments
     */
    getSegments() {
        if (this.type === 'board' || this.type === 'border') return [];

        const cx = this.x;
        const cy = this.y;
        const w = this.width;
        const h = this.height;

        const worldCorners = [
            { x: -w / 2, y: -h / 2 },
            { x: w / 2, y: -h / 2 },
            { x: w / 2, y: h / 2 },
            { x: -w / 2, y: h / 2 }
        ].map(p => rotatePoint(p, this.rotation))
         .map(p => ({ x: p.x + cx, y: p.y + cy }));

        const segments = [];

        if (this.type === 'mirror') {
            const mw = this.width / 2;
            const r1 = rotatePoint({ x: mw, y: 0 }, this.rotation);
            const r2 = rotatePoint({ x: -mw, y: 0 }, this.rotation);
            const sp1 = this.isFlipped ? { x: cx + r2.x, y: cy + r2.y } : { x: cx + r1.x, y: cy + r1.y };
            const sp2 = this.isFlipped ? { x: cx + r1.x, y: cy + r1.y } : { x: cx + r2.x, y: cy + r2.y };
            segments.push({ p1: sp1, p2: sp2, type: 'mirror-front' });
            segments.push({
                p1: worldCorners[2],
                p2: worldCorners[3],
                type: 'blocker'
            });
        } else if (this.type === 'mirror-d') {
            // Reflective length is 0.45 of width, starting from edge
            const edge = this.width / 2;
            const refLength = this.width * 0.45;
            const innerEdge = edge - refLength;
            let refStart, refEnd;
            if (!this.isFlipped) {
                refStart = { x: edge, y: 0 };
                refEnd = { x: innerEdge, y: 0 };
            } else {
                refStart = { x: -innerEdge, y: 0 };
                refEnd = { x: -edge, y: 0 };
            }
            const rRS = rotatePoint(refStart, this.rotation);
            const rRE = rotatePoint(refEnd, this.rotation);
            segments.push({
                p1: { x: cx + rRS.x, y: cy + rRS.y },
                p2: { x: cx + rRE.x, y: cy + rRE.y },
                type: 'mirror-front'
            });
            segments.push({
                p1: worldCorners[2],
                p2: worldCorners[3],
                type: 'blocker'
            });
        } else if (['splitter', 'pbs'].includes(this.type)) {
            const p1 = rotatePoint({ x: -this.width / 2, y: -this.height / 2 }, this.rotation);
            const p2 = rotatePoint({ x: this.width / 2, y: this.height / 2 }, this.rotation);
            segments.push({
                p1: { x: p1.x + cx, y: p1.y + cy },
                p2: { x: p2.x + cx, y: p2.y + cy },
                type: this.type === 'pbs' ? 'pbs' : 'splitter'
            });
        } else if (this.type === 'hwp' || this.type === 'qwp') {
            const start = rotatePoint({ x: 0, y: -this.height / 2 }, this.rotation);
            const end = rotatePoint({ x: 0, y: this.height / 2 }, this.rotation);
            const normal = normalize(rotatePoint({ x: 1, y: 0 }, this.rotation));
            segments.push({
                p1: { x: cx + start.x, y: cy + start.y },
                p2: { x: cx + end.x, y: cy + end.y },
                type: 'waveplate',
                normal
            });
        } else if (this.type === 'dwp') {
            const start = rotatePoint({ x: 0, y: -this.height / 2 }, this.rotation);
            const end = rotatePoint({ x: 0, y: this.height / 2 }, this.rotation);
            const normal = normalize(rotatePoint({ x: 1, y: 0 }, this.rotation));
            segments.push({
                p1: { x: cx + start.x, y: cy + start.y },
                p2: { x: cx + end.x, y: cy + end.y },
                type: 'dwp',
                normal
            });
        } else if (this.type === 'aom') {
            const start = rotatePoint({ x: -this.width / 2, y: 0 }, this.rotation);
            const end = rotatePoint({ x: this.width / 2, y: 0 }, this.rotation);
            const normal = normalize(rotatePoint({ x: 0, y: 1 }, this.rotation));
            segments.push({
                p1: { x: cx + start.x, y: cy + start.y },
                p2: { x: cx + end.x, y: cy + end.y },
                type: 'aom',
                normal
            });
        } else if (this.type === 'lens') {
            const start = rotatePoint({ x: 0, y: -this.height / 2 }, this.rotation);
            const end = rotatePoint({ x: 0, y: this.height / 2 }, this.rotation);
            const normal = normalize(rotatePoint({ x: 1, y: 0 }, this.rotation));
            segments.push({
                p1: { x: cx + start.x, y: cy + start.y },
                p2: { x: cx + end.x, y: cy + end.y },
                type: 'lens',
                normal
            });
        } else if (this.type === 'fiber-coupler') {
            // Cross of two perpendicular segments guarantees any beam hits at least one,
            // regardless of beam angle. Both carry the same arrow normal for the dp check.
            const arrowNormal = normalize(rotatePoint({ x: 1, y: 0 }, this.rotation));
            const r = this.height / 2;
            const a1 = rotatePoint({ x: 0, y: -r }, this.rotation);
            const a2 = rotatePoint({ x: 0, y:  r }, this.rotation);
            segments.push({ p1: { x: cx + a1.x, y: cy + a1.y }, p2: { x: cx + a2.x, y: cy + a2.y }, type: 'fiber-input', normal: arrowNormal });
            const b1 = rotatePoint({ x: -r, y: 0 }, this.rotation);
            const b2 = rotatePoint({ x:  r, y: 0 }, this.rotation);
            segments.push({ p1: { x: cx + b1.x, y: cy + b1.y }, p2: { x: cx + b2.x, y: cy + b2.y }, type: 'fiber-input', normal: arrowNormal });
        } else if (this.type === 'amplifier') {
            // Amplifier has fiber input (left) and direct laser output (right)
            // No ray interaction segments needed - light comes in via fiber connection
            // and outputs as a new ray from the output face
        } else if (this.type === 'twinleaf') {
            // Twinleaf is a passive reference device - no optical interaction
        } else if (this.type === 'cell') {
            const start = rotatePoint({ x: 0, y: -this.height / 2 }, this.rotation);
            const end   = rotatePoint({ x: 0, y:  this.height / 2 }, this.rotation);
            const normal = normalize(rotatePoint({ x: 1, y: 0 }, this.rotation));
            segments.push({
                p1: { x: cx + start.x, y: cy + start.y },
                p2: { x: cx + end.x,   y: cy + end.y   },
                type: 'cell',
                normal
            });
            const start2 = rotatePoint({ x: -this.width / 2, y: 0 }, this.rotation);
            const end2   = rotatePoint({ x:  this.width / 2, y: 0 }, this.rotation);
            const normal2 = normalize(rotatePoint({ x: 0, y: 1 }, this.rotation));
            segments.push({
                p1: { x: cx + start2.x, y: cy + start2.y },
                p2: { x: cx + end2.x,   y: cy + end2.y   },
                type: 'cell',
                normal: normal2
            });
        } else if (this.type === 'custom') {
            const behavior = this.customBehavior || 'none';
            if (behavior === 'blocker') {
                for (let i = 0; i < 4; i++) {
                    segments.push({ p1: worldCorners[i], p2: worldCorners[(i + 1) % 4], type: 'blocker' });
                }
            } else if (behavior === 'mirror') {
                const r1 = rotatePoint({ x: -w / 2, y: 0 }, this.rotation);
                const r2 = rotatePoint({ x: w / 2, y: 0 }, this.rotation);
                segments.push({
                    p1: { x: cx + r1.x, y: cy + r1.y },
                    p2: { x: cx + r2.x, y: cy + r2.y },
                    type: 'custom-mirror'
                });
            } else if (behavior === 'splitter') {
                const p1 = rotatePoint({ x: -w / 2, y: -h / 2 }, this.rotation);
                const p2 = rotatePoint({ x: w / 2, y: h / 2 }, this.rotation);
                segments.push({
                    p1: { x: p1.x + cx, y: p1.y + cy },
                    p2: { x: p2.x + cx, y: p2.y + cy },
                    type: 'splitter'
                });
            } else if (behavior === 'polarizer' || behavior === 'attenuator') {
                const start = rotatePoint({ x: 0, y: -h / 2 }, this.rotation);
                const end = rotatePoint({ x: 0, y: h / 2 }, this.rotation);
                segments.push({
                    p1: { x: cx + start.x, y: cy + start.y },
                    p2: { x: cx + end.x, y: cy + end.y },
                    type: 'custom-' + behavior
                });
            }
            // behavior 'none': visual marker, no optical interaction
        } else if (this.type === 'measure' || this.type === 'marker') {
            // Annotations have no optical interaction
        } else if (this.type === 'filter') {
            const start = rotatePoint({ x: 0, y: -this.height / 2 }, this.rotation);
            const end = rotatePoint({ x: 0, y: this.height / 2 }, this.rotation);
            segments.push({
                p1: { x: cx + start.x, y: cy + start.y },
                p2: { x: cx + end.x, y: cy + end.y },
                type: 'filter'
            });
        } else if (this.type === 'iris') {
            // Iris pass-through segment (vertical line through center)
            const start = rotatePoint({ x: 0, y: -this.height / 2 }, this.rotation);
            const end = rotatePoint({ x: 0, y: this.height / 2 }, this.rotation);
            segments.push({
                p1: { x: cx + start.x, y: cy + start.y },
                p2: { x: cx + end.x, y: cy + end.y },
                type: 'iris'
            });
        } else {
            let intType = 'blocker';
            if (this.type === 'detector') intType = 'blocker';
            for (let i = 0; i < 4; i++) {
                segments.push({
                    p1: worldCorners[i],
                    p2: worldCorners[(i + 1) % 4],
                    type: intType
                });
            }
        }

        return segments;
    }
}


