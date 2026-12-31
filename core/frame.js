/**
 * @fileoverview Object representing a workspace frame.
 * @author Unsandboxed
 */

import goog from '../closure-library/closure/goog/base.js';
import Blockly from './blockly_namespace.js';
import './contextmenu.js';
import './events.js';
import './utils.js';
import {applyAnnotationColour, colourButton, positionColourButton} from './annotation_colour.js';
import '../closure-library/closure/goog/dom/dom.js';

/**
 * @constructor
 * @param {!Blockly.WorkspaceSvg} workspace The workspace to render in.
 * @param {!Object} data The frame data (x, y, width, height, title, color).
 */
Blockly.Frame = function(workspace, data) {
  /** @type {!Blockly.WorkspaceSvg} */
  this.workspace_ = workspace;

  /** @type {string} */
  this.id = data.id || Blockly.utils.genUid();

  /** @type {boolean} */
  this.isFrame = true;

  this.x = data.x || 0;
  this.y = data.y || 0;
  this.width = data.width || 200;
  this.height = data.height || 150;
  this.userWidth_ = data.width || 200;
  this.userHeight_ = data.height || 150;
  this.userRight_ = this.x + this.userWidth_;
  this.userBottom_ = this.y + this.userHeight_;

  this.isMinimized_ = false;
  this.oldHeight_ = this.height;
  this.isLocked_ = !!data.locked;

  this.title = data.title || "New Group";
  this.color = data.color || Blockly.Colours.motion.primary;
  this.customColor = data.customColor || null;

  /** @type {SVGElement} */
  this.svgGroup_ = null;

  this.createDom();
  this.applyColorStyles_();
  
  this.changeWrapper_ = this.onWorkspaceChange_.bind(this);
  this.workspace_.addChangeListener(this.changeWrapper_);

  /** @private {?Blockly.BlockDragSurfaceSvg} */
  this.dragSurface_ = Blockly.utils.is3dSupported() &&
    workspace.getBlockDragSurface() ? workspace.getBlockDragSurface() : null;

  /** @private {?number} */
  this.deleteArea_ = Blockly.DELETE_AREA_NONE;

  /** @private {boolean} */
  this.wouldDeleteFrame_ = false;

  /** @private {?SVGGElement} */
  this.dragContainerGroup_ = null;

  /** @private {number} */
  this.dragDeltaX_ = 0;

  /** @private {number} */
  this.dragDeltaY_ = 0;

  /** @private {boolean} */
  this.isOnDragSurface_ = false;

  /** @private {boolean} */
  this.pendingWorkspaceRender_ = false;

  /** @private {?number} */
  this.pendingRenderHandle_ = null;

  /** @private {?Object} */
  this.pendingWorkspaceRenderOldState_ = null;
};

/**
 * Header height used by frame UI.
 * @type {number}
 * @const
 */
Blockly.Frame.HEADER_HEIGHT = 32;
Blockly.Frame.PADDING = 24;

/**
 * Header icon inset from the edge.
 * @type {number}
 * @const
 */
Blockly.Frame.HEADER_ICON_INSET = 0;

/**
 * Header minimize icon size.
 * @type {number}
 * @const
 */
Blockly.Frame.MINIMIZE_ICON_SIZE = 32;

/**
 * Header delete icon size.
 * @type {number}
 * @const
 */
Blockly.Frame.DELETE_ICON_SIZE = 32;

/**
 * Opacity used for the temporary drag ghost group.
 * @type {number}
 * @const
 */
Blockly.Frame.DRAG_GHOST_OPACITY = 0.92;

/**
 * Create the SVG elements for the frame.
 */
Blockly.Frame.prototype.createDom = function() {
  var iconMiddleY = (Blockly.Frame.HEADER_HEIGHT / 2);

  this.svgGroup_ = Blockly.utils.createSvgElement('g', {
    'class': 'blocklyFrame',
    'transform': 'translate(' + this.x + ',' + this.y + ')'
  }, this.workspace_.svgFrameCanvas_);

  // Identifier for core engine bumping/overlap checks
  this.svgGroup_.isBlocklyFrame = true;

  this.rect_ = Blockly.utils.createSvgElement('rect', {
    'class': 'blocklyFrameBody',
    'width': this.width,
    'height': this.height,
    'fill': this.color,
    'fill-opacity': 0.05,
    'stroke': this.color,
    'stroke-width': 1,
    'stroke-dasharray': '4,4',
    'rx': 4, 'ry': 4,
    'style': 'pointer-events: all;'
  }, this.svgGroup_);

  this.header_ = Blockly.utils.createSvgElement('rect', {
    'class': 'blocklyFrameHeader',
    'width': this.width,
    'height': Blockly.Frame.HEADER_HEIGHT,
    'fill': this.color,
    'fill-opacity': 0.8,
    'rx': 4, 'ry': 4
  }, this.svgGroup_);

  // Create a resize handle that visually matches Scratch comment resize gripper.
  // Use the same structure: a grab triangle (invisible) plus two diagonal lines.
  var resizeClass = this.workspace_.RTL ? 'scratchCommentResizeSW' : 'scratchCommentResizeSE';
  this.resizeHandle_ = Blockly.utils.createSvgElement('g', {
    'class': resizeClass
  }, this.svgGroup_);
  var resizeSize = (Blockly.ScratchBubble && Blockly.ScratchBubble.RESIZE_SIZE) || 16;
  var outerPad = (Blockly.ScratchBubble && Blockly.ScratchBubble.RESIZE_OUTER_PAD) || 8;
  var cornerPad = (Blockly.ScratchBubble && Blockly.ScratchBubble.RESIZE_CORNER_PAD) || 4;
  // Invisible padded triangle to expand touch target.
  Blockly.utils.createSvgElement('polygon', {
    'points': [
      -outerPad, resizeSize + cornerPad,
      resizeSize + cornerPad, resizeSize + cornerPad,
      resizeSize + cornerPad, -outerPad
    ].join(' ')
  }, this.resizeHandle_);
  // Two diagonal grip lines to match Scratch style.
  Blockly.utils.createSvgElement('line', {
    'class': 'blocklyResizeLine',
    'x1': resizeSize / 3, 'y1': resizeSize - 1,
    'x2': resizeSize - 1, 'y2': resizeSize / 3
  }, this.resizeHandle_);
  Blockly.utils.createSvgElement('line', {
    'class': 'blocklyResizeLine',
    'x1': resizeSize * 2 / 3, 'y1': resizeSize - 1,
    'x2': resizeSize - 1, 'y2': resizeSize * 2 / 3
  }, this.resizeHandle_);
  
  this.updateHandlePosition_();
  
  Blockly.bindEventWithChecks_(this.resizeHandle_, 'mousedown', this, this.onMouseDownResize_);
  Blockly.bindEventWithChecks_(this.header_, 'mousedown', this, this.onMouseDown_);
  Blockly.bindEventWithChecks_(this.rect_, 'mousedown', this, this.onBodyMouseDown_);

  this.minimizeButton_ = Blockly.utils.createSvgElement('image', {
    'class': 'blocklyFrameMinimize',
    'x': Blockly.Frame.HEADER_ICON_INSET,
    'y': iconMiddleY - Blockly.Frame.MINIMIZE_ICON_SIZE / 2,
    'width': Blockly.Frame.MINIMIZE_ICON_SIZE,
    'height': Blockly.Frame.MINIMIZE_ICON_SIZE,
    'style': 'cursor: pointer;'
  }, this.svgGroup_);
  this.updateMinimizeIcon_();
  
  Blockly.bindEventWithChecks_(this.minimizeButton_, 'mousedown', this, this.toggleMinimize_);

  this.deleteButton_ = Blockly.utils.createSvgElement('image', {
    'class': 'blocklyFrameDelete',
    'y': iconMiddleY - Blockly.Frame.DELETE_ICON_SIZE / 2,
    'width': Blockly.Frame.DELETE_ICON_SIZE,
    'height': Blockly.Frame.DELETE_ICON_SIZE,
    'style': 'cursor: pointer;'
  }, this.svgGroup_);
  this.deleteButton_.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href',
      this.workspace_.options.pathToMedia + 'delete-x.svg');
  Blockly.bindEventWithChecks_(this.deleteButton_, 'mousedown', this, this.onDeleteMouseDown_);
  this.colourButton_ = colourButton(this, this.svgGroup_);

  this.text_ = Blockly.utils.createSvgElement('text', {
    'class': 'blocklyText blocklyFrameText',
    'x': Blockly.Frame.HEADER_ICON_INSET + Blockly.Frame.MINIMIZE_ICON_SIZE + 8,
    'y': (Blockly.Frame.HEADER_HEIGHT / 2),
    'dominant-baseline': 'middle',
    'alignment-baseline': 'middle',
    'style': 'font-size: 12pt; font-weight: bold; pointer-events: none; ' +
             'font-family: "Helvetica Neue", Helvetica, sans-serif;'
  }, this.svgGroup_);
  this.text_.textContent = this.title;

  this.updateHeaderControls_();
};

/**
 * Update the frame's size, position, and color based on its contents and user input.
 * @param {boolean=} restoring Use recorded bounds during undo, before member moves have replayed.
 * @public
 */
Blockly.Frame.prototype.render = function(restoring) {
  var blocks = this.getBlocksInside_();
  this.updateColorFromBlocks_(blocks);
  var headerHeight = Blockly.Frame.HEADER_HEIGHT;
  var minLeft = this.x;
  var minTop = this.y;
  var rightEdge = this.userRight_;
  var bottomEdge = this.userBottom_;

  if (!restoring && !this.previewBounds_ && !this.isMinimized_ && blocks.length > 0) {
    var contentBounds = this.getContentBounds_(blocks);
    minLeft = Math.min(minLeft, contentBounds.x);
    minTop = Math.min(minTop, contentBounds.y);
    rightEdge = Math.max(rightEdge, contentBounds.x + contentBounds.width);
    bottomEdge = Math.max(bottomEdge, contentBounds.y + contentBounds.height);
  }

  this.x = minLeft;
  this.y = minTop;
  this.userRight_ = rightEdge;
  this.userBottom_ = bottomEdge;
  var count = blocks.length;
  this.text_.textContent = this.isMinimized_ ?
      this.title + ' \u00b7 ' + count + (count === 1 ? ' script' : ' scripts') : this.title;
  this.width = this.isMinimized_ ?
      Math.ceil(this.text_.x.baseVal.getItem(0).value + this.text_.getComputedTextLength() + 8) :
      Math.max(100, rightEdge - this.x);
  this.height = this.isMinimized_ ? headerHeight : Math.max(50, bottomEdge - this.y);
  this.userWidth_ = this.userRight_ - this.x;
  this.userHeight_ = this.userBottom_ - this.y;

  if (!this.previewBounds_) {
    if (this.drawnPreview_) this.previewDropBounds(null);
    else this.drawBounds_(this);
  }
};

Blockly.Frame.prototype.drawBounds_ = function(bounds) {
  this.svgGroup_.setAttribute('transform', 'translate(' + bounds.x + ',' + bounds.y + ')');
  this.rect_.setAttribute('width', bounds.width);
  this.rect_.setAttribute('height', bounds.height);
  this.header_.setAttribute('width', bounds.width);
  this.updateHeaderControls_(bounds.width);
  this.updateHandlePosition_(bounds.width, bounds.height);
};

/**
 * Request the workspace to recompute its visible content extents after a
 * frame changes size or position.
 * @private
 */
Blockly.Frame.prototype.resizeWorkspaceContents_ = function() {
  if (this.workspace_ && typeof this.workspace_.resizeContents === 'function') {
    this.workspace_.resizeContents();
  }
};

/**
 * Update frame header control positions for the current width/state.
 * @private
 */
Blockly.Frame.prototype.updateHeaderControls_ = function(width = this.width) {
  positionColourButton(this.colourButton_, width - Blockly.Frame.DELETE_ICON_SIZE - 18,
      !this.isMinimized_ && !this.isLocked_);
  if (this.deleteButton_) {
    this.deleteButton_.setAttribute('x', width - Blockly.Frame.HEADER_ICON_INSET -
        Blockly.Frame.DELETE_ICON_SIZE);
  }
  this.updateMinimizeIcon_();
};

/**
 * Update the minimize icon to match the current frame state.
 * @private
 */
Blockly.Frame.prototype.updateMinimizeIcon_ = function() {
  if (!this.minimizeButton_) {
    return;
  }
  this.minimizeButton_.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href',
      this.workspace_.options.pathToMedia +
      (this.isMinimized_ ? 'comment-arrow-up.svg' : 'comment-arrow-down.svg'));
};

/**
 * Update the frame color based on the first block found within its boundaries.
 * @private
 */
Blockly.Frame.prototype.updateColorFromBlocks_ = function(blocks) {
  // Keep the current frame color while minimized. Collapsing shrinks bounds to
  // the header, which can temporarily exclude contained stacks from ownership
  // checks and incorrectly reset color to the default.
  if (this.isMinimized_) {
    return;
  }

  var defaultColor = Blockly.Colours.motion.primary;
  var newColor = defaultColor;
  var topBlock = null;

  if (blocks.length > 0 && blocks[0]) {
    topBlock = blocks[0];
    // Scratch/Blockly blocks use getColour to return a hex string.
    if (typeof topBlock.getColour === 'function') {
      newColor = topBlock.getColour();
    }
  }

  // Update DOM only if the color has changed to optimize performance.
  if (this.color !== newColor) {
    var oldColor = this.color;
    this.color = newColor;
    this.applyColorStyles_(topBlock);
    Blockly.Events.fire(new Blockly.Events.FrameChange(
        this, 'color', oldColor, newColor));
  }
};

/**
 * Apply the current frame color to all SVG sub-elements.
 * @param {Blockly.BlockSvg=} opt_block Optional block to extract secondary colors from.
 * @private
 */
Blockly.Frame.prototype.applyColorStyles_ = function(opt_block) {
  if (!this.svgGroup_) {
    return;
  }

  // Update the main body fill and header
  this.rect_.setAttribute('fill', this.color);
  this.header_.setAttribute('fill', this.color);
  applyAnnotationColour(this, this.svgGroup_);


  // Prefer tertiary for outline contrast, then secondary, then base color.
  var outlineColor = this.color === Blockly.Colours.motion.primary ? Blockly.Colours.motion.tertiary : this.color;
  if (opt_block) {
    if (typeof opt_block.getColourTertiary === 'function') {
      outlineColor = opt_block.getColourTertiary();
    } else if (typeof opt_block.getColourSecondary === 'function') {
      outlineColor = opt_block.getColourSecondary();
    }
  }
  this.rect_.setAttribute('stroke', outlineColor);
};

/**
 * Position the resize handle at the bottom-right corner of the frame.
 * @private
 */
Blockly.Frame.prototype.updateHandlePosition_ = function(width = this.width, height = this.height) {
  var resizeSize = (Blockly.ScratchBubble && Blockly.ScratchBubble.RESIZE_SIZE) || 16;
  var cornerPad = (Blockly.ScratchBubble && Blockly.ScratchBubble.RESIZE_CORNER_PAD) || 4;
  var hX = width - (resizeSize + cornerPad);
  var hY = height - (resizeSize + cornerPad);
  this.resizeHandle_.setAttribute('transform', 'translate(' + hX + ',' + hY + ')');
};

/**
 * Move the frame and its captured blocks by a relative offset.
 * @param {number} dx Horizontal offset.
 * @param {number} dy Vertical offset.
 */
Blockly.Frame.prototype.moveBy = function(dx, dy) {
  var blocksToMove = this.capturedBlocks_ ||
      (this.isMinimized_ ? this.minimizedBlocks_ : this.getBlocksInside_());
  for (var i = 0, block; block = blocksToMove[i]; i++) {
    // Only move top-level blocks; Blockly automatically moves children.
    if (block.workspace && !block.getParent()) {
      block.moveBy(dx, dy);
    }
  }
  // Live bubbles already follow their icon anchor in moveConnections_.
  // A closed, explicitly positioned comment has only a stored workspace XY.
  this.forEachAttachedComment_(blocksToMove, function(comment) {
    if (!comment.isVisible() && !comment.needsAutoPositioning_) {
      var xy = comment.getXY();
      comment.moveTo(xy.x + dx, xy.y + dy);
    }
  });
  this.x += dx;
  this.y += dy;
  this.userRight_ += dx;
  this.userBottom_ += dy;
  this.svgGroup_.setAttribute('transform', 'translate(' + this.x + ',' + this.y + ')');
};

Blockly.Frame.prototype.forEachAttachedComment_ = function(heads, callback) {
  heads.forEach(function(head) {
    if (!head.workspace || head.getParent()) return;
    head.getDescendants(false).forEach(function(block) {
      if (block.comment instanceof Blockly.ScratchBlockComment) callback(block.comment);
    });
  });
};

/**
 * Automatically resize and reposition the frame to tightly fit all contained blocks.
 * @public
 */
Blockly.Frame.prototype.autoResizeToContents = function() {
  var blocks = this.getBlocksInside_();
  if (blocks.length === 0) {
    return;
  }

  var contentBounds = this.getContentBounds_(blocks);
  this.x = contentBounds.x;
  this.y = contentBounds.y;
  // Enforce minimums to remain consistent with render() constraints.
  this.width = Math.max(100, contentBounds.width);
  this.height = Math.max(50, contentBounds.height);
  this.userRight_ = this.x + this.width;
  this.userBottom_ = this.y + this.height;
  this.userWidth_ = this.width;
  this.userHeight_ = this.height;

  // Apply to DOM.
  this.svgGroup_.setAttribute('transform', 'translate(' + this.x + ',' + this.y + ')');
  this.rect_.setAttribute('width', this.width);
  this.rect_.setAttribute('height', this.height);
  this.header_.setAttribute('width', this.width);

  this.updateHeaderControls_();
  
  this.updateHandlePosition_();
};

/**
 * Encode a frame as XML, excluding positional attributes.
 * @param {boolean=} opt_noId True if the encoder should skip the frame ID.
 * @return {!Element} XML element.
 * @public
 */
Blockly.Frame.prototype.toXml = function(opt_noId) {
  var element = goog.dom.createDom('frame');
  if (!opt_noId) {
    element.setAttribute('id', this.id);
  }
  element.setAttribute('title', this.title || '');
  element.setAttribute('color', this.color || Blockly.Colours.motion.primary);
  element.setAttribute('members', JSON.stringify(this.getMemberIds_()));
  if (this.customColor) element.setAttribute('customcolor', this.customColor);
  if (this.isMinimized_) {
    element.setAttribute('minimized', true);
  }
  if (this.isLocked_) {
    element.setAttribute('locked', true);
  }
  return element;
};

/**
 * Encode a frame as XML with XY coordinates.
 * @param {boolean=} opt_noId True if the encoder should skip the frame ID.
 * @return {!Element} XML element.
 * @public
 */
Blockly.Frame.prototype.toXmlWithXY = function(opt_noId) {
  var element = this.toXml(opt_noId);
  element.setAttribute('x', Math.round(this.x));
  element.setAttribute('y', Math.round(this.y));
  element.setAttribute('w', Math.round(this.userWidth_));
  element.setAttribute('h', Math.round(this.userHeight_));
  return element;
};

/**
 * Decode an XML frame tag and return the parsed attributes.
 * @param {!Element} xml XML frame element.
 * @return {!Object} Parsed frame attributes.
 * @public
 */
Blockly.Frame.parseAttributes = function(xml) {
  var x = parseInt(xml.getAttribute('x'), 10);
  var y = parseInt(xml.getAttribute('y'), 10);
  var w = parseInt(xml.getAttribute('w'), 10);
  var h = parseInt(xml.getAttribute('h'), 10);
  return {
    id: xml.getAttribute('id') || undefined,
    x: isNaN(x) ? 0 : x,
    y: isNaN(y) ? 0 : y,
    width: isNaN(w) ? 200 : w,
    height: isNaN(h) ? 150 : h,
    title: xml.getAttribute('title') || 'New Group',
    color: xml.getAttribute('color') || Blockly.Colours.motion.primary,
    minimized: xml.getAttribute('minimized') === 'true',
    locked: xml.getAttribute('locked') === 'true'
  };
};

/**
 * Decode an XML frame tag and create a frame on a rendered workspace.
 * @param {!Element} xmlFrame XML frame element.
 * @param {!Blockly.WorkspaceSvg} workspace The workspace.
 * @return {?Blockly.Frame} The created frame, or null if not created.
 * @public
 */
Blockly.Frame.fromXml = function(xmlFrame, workspace) {
  if (!workspace.rendered || !workspace.svgFrameCanvas_) {
    return null;
  }

  var info = Blockly.Frame.parseAttributes(xmlFrame);
  const members = xmlFrame.hasAttribute('members') ? JSON.parse(xmlFrame.getAttribute('members')) : null;
  if (xmlFrame.hasAttribute('members') && !(Array.isArray(members) && members.every(id => typeof id === 'string'))) {
    throw new Error('Invalid frame members: expected an array of block IDs');
  }

  var frame = new Blockly.Frame(workspace, {
    id: info.id,
    x: info.x,
    y: info.y,
    width: info.width,
    height: info.height,
    title: info.title,
    color: info.color,
    customColor: xmlFrame.getAttribute('customcolor'),
    locked: info.locked
  });
  if (!workspace.frames_) {
    workspace.frames_ = [];
  }
  workspace.frames_.push(frame);

  // Older projects store frame rectangles, not membership.
  workspace.getTopBlocks(false).forEach(function(block) {
    if (!workspace.blockFrameOwnership_[block.id] &&
        (members ? members.includes(block.id) : frame.containsScriptHead_(block))) {
      workspace.blockFrameOwnership_[block.id] = frame.id;
    }
  });
  if (info.minimized) {
    frame.toggleMinimize_(null, true);
  } else {
    frame.render();
  }
  // Re-run once after hydration to stabilize ownership/color when switching
  // targets or tabs, where block/frame event ordering can vary.
  setTimeout(function() {
    if (!frame.workspace_ || !frame.svgGroup_) {
      return;
    }
    frame.render();
  }, 0);
  frame.resizeWorkspaceContents_();
  return frame;
};

/**
 * Capture frame state used for undo/redo.
 * @return {!Object} Frame state.
 * @private
 */
Blockly.Frame.prototype.getStateForUndo_ = function() {
  return {
    x: this.x,
    y: this.y,
    userRight: this.userRight_,
    userBottom: this.userBottom_,
    minimized: this.isMinimized_
  };
};

/**
 * Apply undo/redo state to this frame.
 * @param {!Object} state State captured by getStateForUndo_.
 * @private
 */
Blockly.Frame.prototype.applyStateFromUndo_ = function(state) {
  if (!state) {
    return;
  }
  this.x = state.x;
  this.y = state.y;
  this.userRight_ = state.userRight;
  this.userBottom_ = state.userBottom;
  this.userWidth_ = this.userRight_ - this.x;
  this.userHeight_ = this.userBottom_ - this.y;
  this.render(true);
};

/**
 * Apply an undo/redo title change.
 * @param {string} title Frame title.
 * @private
 */
Blockly.Frame.prototype.setTitleFromUndo_ = function(title) {
  this.title = title;
  if (this.isMinimized_) {
    this.render();
    this.resizeWorkspaceContents_();
  } else {
    this.text_.textContent = title;
  }
};

/**
 * Apply an undo/redo minimized state.
 * @param {boolean} minimized Whether the frame should be minimized.
 * @private
 */
Blockly.Frame.prototype.setMinimizedFromUndo_ = function(minimized) {
  if (this.isMinimized_ !== minimized) {
    this.toggleMinimize_(null, true);
  }
};

/**
 * Apply an undo/redo lock state.
 * @param {boolean} locked Whether the frame should be locked.
 * @private
 */
Blockly.Frame.prototype.setLockedFromUndo_ = function(locked) {
  this.isLocked_ = !!locked;
};

/**
 * Apply an undo/redo color change.
 * @param {string} color Frame color.
 * @private
 */
Blockly.Frame.prototype.setColorFromUndo_ = function(color) {
  this.color = color || Blockly.Colours.motion.primary;
  this.applyColorStyles_();
};

/**
 * Check if a coordinate point is within the bounds of the frame.
 * @param {number} x The X coordinate on the workspace.
 * @param {number} y The Y coordinate on the workspace.
 * @return {boolean} True if the point is inside.
 */
Blockly.Frame.prototype.isPointInside = function(x, y) {
  return x >= this.x &&
         x <= (this.x + this.width) &&
         y >= this.y &&
         y <= (this.y + this.height);
};

Blockly.Frame.dropTargetAt = function(workspace, block, xy) {
  var owner = workspace.getFrameById(workspace.blockFrameOwnership_[block.id]);
  if (owner && (owner.isMinimized_ || owner.isPointInside(xy.x, xy.y))) return owner;
  var target = null;
  for (var frame of workspace.frames_) {
    if (!frame.isMinimized_ && !frame.isLocked_ && frame.isPointInside(xy.x, xy.y) &&
        (!target || frame.width * frame.height <= target.width * target.height)) target = frame;
  }
  return target;
};

Blockly.Frame.prototype.acceptScriptDrop = function(block) {
  var ownership = this.workspace_.blockFrameOwnership_;
  var oldOwner = this.workspace_.getFrameById(ownership[block.id]);
  if (oldOwner && oldOwner !== this) oldOwner.queueWorkspaceRender_(oldOwner.getStateForUndo_());
  this.workspace_.setScriptFrame_(block.id, this);
  var old = this.getStateForUndo_();
  var width = this.width, height = this.height;
  this.previewBounds_ = null;
  this.render();
  if (old.x === this.x && old.y === this.y && width === this.width && height === this.height) return;
  this.resizeWorkspaceContents_();
  Blockly.Events.fire(new Blockly.Events.FrameChange(this, 'state', old, this.getStateForUndo_()));
};

// Only the SVG follows the predicted bounds. Hit testing, ownership and undo
// keep using the real frame until the drop is committed.
Blockly.Frame.prototype.previewDropBounds = function(bounds, nearEdge) {
  if (!bounds && !this.drawnPreview_) return;
  const x = bounds ? Math.min(this.x, bounds.left - Blockly.Frame.PADDING) : this.x;
  const y = bounds ? Math.min(this.y, bounds.top - Blockly.Frame.PADDING - Blockly.Frame.HEADER_HEIGHT) : this.y;
  const right = this.x + this.width, bottom = this.y + this.height;
  const dest = {x, y, width: (bounds ? Math.max(right, bounds.right + Blockly.Frame.PADDING) : right) - x,
    height: (bounds ? Math.max(bottom, bounds.bottom + Blockly.Frame.PADDING) : bottom) - y};
  const now = performance.now();
  if (!this.previewBounds_ && bounds) this.previewAfter_ = nearEdge ? now + 65 : now;
  if (!nearEdge) this.previewAfter_ = 0;
  this.previewBounds_ = bounds ? dest : null;
  if (this.previewFrame_) return;
  const visual = this.drawnPreview_ || {x: this.x, y: this.y, width: this.width, height: this.height};
  this.drawnPreview_ = visual;
  let last = now;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = time => {
    if (time < this.previewAfter_) {
      last = time;
      this.previewFrame_ = requestAnimationFrame(tick);
      return;
    }
    const target = this.previewBounds_ || this;
    const t = reducedMotion ? 1 : 1 - Math.exp(-Math.max(0, time - last) / 32);
    last = time;
    let done = true;
    for (const key of Object.keys(visual)) {
      const diff = target[key] - visual[key];
      if (Math.abs(diff) < 0.25 || t === 1) visual[key] = target[key];
      else {
        visual[key] += diff * t;
        done = false;
      }
    }
    this.drawBounds_(visual);
    this.previewFrame_ = done ? null : requestAnimationFrame(tick);
    if (done && !this.previewBounds_) this.drawnPreview_ = null;
  };
  this.previewFrame_ = requestAnimationFrame(tick);
};

/**
 * Dispose of the frame, removing its SVG elements and change listeners.
 * @public
 */
Blockly.Frame.prototype.dispose = function() {
  cancelAnimationFrame(this.previewFrame_);
  this.previewFrame_ = null;
  this.setDragVisual_(false);
  if (this.onMouseMoveWrapper_) {
    Blockly.unbindEvent_(this.onMouseMoveWrapper_);
    this.onMouseMoveWrapper_ = null;
  }
  if (this.onMouseUpWrapper_) {
    Blockly.unbindEvent_(this.onMouseUpWrapper_);
    this.onMouseUpWrapper_ = null;
  }
  if (this.onMouseMoveResizeWrapper_) {
    Blockly.unbindEvent_(this.onMouseMoveResizeWrapper_);
    this.onMouseMoveResizeWrapper_ = null;
  }
  if (this.onMouseUpResizeWrapper_) {
    Blockly.unbindEvent_(this.onMouseUpResizeWrapper_);
    this.onMouseUpResizeWrapper_ = null;
  }

  if (this.changeWrapper_ && this.workspace_) {
    this.workspace_.removeChangeListener(this.changeWrapper_);
    this.changeWrapper_ = null;
  }

  if (this.pendingRenderHandle_ !== null) {
    if (typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.pendingRenderHandle_);
    } else {
      clearTimeout(this.pendingRenderHandle_);
    }
    this.pendingRenderHandle_ = null;
  }
  this.pendingWorkspaceRender_ = false;
  this.pendingWorkspaceRenderOldState_ = null;

  if (this.dragContainerGroup_) this.moveOffDragSurface_();
  if (this.isMinimized_) {
    this.forEachAttachedComment_(this.minimizedBlocks_, comment => comment.setFrameHidden(false));
    this.minimizedBlocks_.forEach(function(block) {
      if (block.workspace) block.setVisible(true);
    });
  }

  if (this.svgGroup_) {
    goog.dom.removeNode(this.svgGroup_);
    this.svgGroup_ = null;
  }

  if (this.workspace_ && this.workspace_.frames_) {
    var index = this.workspace_.frames_.indexOf(this);
    if (index !== -1) {
      this.workspace_.frames_.splice(index, 1);
    }
  }

  if (this.workspace_ && this.workspace_.blockFrameOwnership_) {
    for (var blockId in this.workspace_.blockFrameOwnership_) {
      if (this.workspace_.blockFrameOwnership_[blockId] == this.id) {
        delete this.workspace_.blockFrameOwnership_[blockId];
      }
    }
  }

  this.workspace_ = null;
  this.dragSurface_ = null;
  this.dragContainerGroup_ = null;
  this.isOnDragSurface_ = false;
  this.rect_ = null;
  this.header_ = null;
  this.resizeHandle_ = null;
};

/**
 * Handle mousedown on the frame header to begin dragging.
 * @param {!Event} e Mouse down event.
 * @private
 */
Blockly.Frame.prototype.onMouseDown_ = function(e) {
  if (this.isDragging_) {
    return;
  }
  if (Blockly.utils.isRightButton(e)) {
    this.showContextMenu_(e);
    e.stopPropagation();
    e.preventDefault();
    return;
  }
  this.workspace_.markFocused();
  if (this.drawnPreview_) {
    cancelAnimationFrame(this.previewFrame_);
    this.previewBounds_ = this.drawnPreview_ = null;
    this.drawBounds_(this);
  }
  Blockly.hideChaff();
  this.isDragging_ = true;
  this.preDragState_ = this.getStateForUndo_();
  this.startDragMouseX_ = e.clientX;
  this.startDragMouseY_ = e.clientY;
  this.dragDeltaX_ = 0;
  this.dragDeltaY_ = 0;
  if (typeof this.workspace_.recordCachedAreas === 'function') {
    this.workspace_.recordCachedAreas();
  }

  this.onMouseMoveWrapper_ = Blockly.bindEventWithChecks_(document, 'mousemove', this, this.onMouseMove_);
  this.onMouseUpWrapper_ = Blockly.bindEventWithChecks_(document, 'mouseup', this, this.onMouseUp_);
  
  e.stopPropagation();
  e.preventDefault();
};

/**
 * Handle mousedown on the frame body.
 * @param {!Event} e Mouse down event.
 * @private
 */
Blockly.Frame.prototype.onBodyMouseDown_ = function(e) {
  if (!Blockly.utils.isRightButton(e)) {
    return;
  }
  this.showContextMenu_(e);
  e.stopPropagation();
  e.preventDefault();
};

/**
 * Handle mouse move while dragging the frame.
 * @param {!Event} e Mouse move event.
 * @private
 */
Blockly.Frame.prototype.onMouseMove_ = function(e) {
  var dx = e.clientX - this.startDragMouseX_;
  var dy = e.clientY - this.startDragMouseY_;
  if (!this.dragContainerGroup_) {
    if (Math.hypot(dx, dy) <= Blockly.DRAG_RADIUS) return;
    this.capturedBlocks_ = this.isMinimized_ ? this.minimizedBlocks_ : this.getBlocksInside_();
    this.isOnDragSurface_ = this.moveToDragSurface_();
    for (const root of this.dragContainerGroup_.children) {
      root.getAnimations?.().forEach(animation => {
        if (animation.id === 'blockly-jelly-landing') animation.cancel();
      });
    }
    this.setDragVisual_(true);
    this.workspace_.getAudioManager().play('disconnect', 0.45, true);
  }
  this.dragDeltaX_ = dx / this.workspace_.scale;
  this.dragDeltaY_ = dy / this.workspace_.scale;

  if (this.dragSurface_ && this.isOnDragSurface_) {
    this.dragSurface_.translateSurface(this.dragDeltaX_, this.dragDeltaY_);
    const mode = Blockly.FeatureFlags.jellyBlocksMode;
    if (mode === 'subtle' || mode === 'violence') {
      this.jelly_ = Blockly.BlockDragger.updateJelly_(this.jelly_, this.dragContainerGroup_, e, {x: dx, y: dy});
    }
  } else {
    this.dragContainerGroup_.setAttribute('transform',
        'translate(' + this.dragDeltaX_ + ',' + this.dragDeltaY_ + ')');
  }
  this.updateDeleteDragState_(e);
};

/**
 * Stop dragging the frame.
 * @param {!Event} e Mouse move event.
 * @private
 */
Blockly.Frame.prototype.onMouseUp_ = function(e) {
  if (this.onMouseMoveWrapper_) {
    Blockly.unbindEvent_(this.onMouseMoveWrapper_);
    this.onMouseMoveWrapper_ = null;
  }
  if (this.onMouseUpWrapper_) {
    Blockly.unbindEvent_(this.onMouseUpWrapper_);
    this.onMouseUpWrapper_ = null;
  }

  this.isDragging_ = false;
  if (!this.dragContainerGroup_) {
    this.preDragState_ = null;
    return;
  }
  this.setDragVisual_(false);

  // Refresh delete state once at drop position.
  if (e) {
    this.updateDeleteDragState_(e);
  }
  var droppedInDeleteArea = this.deleteArea_ != Blockly.DELETE_AREA_NONE;

  // Clear drag deletion affordance and trashcan state.
  this.setDeleteStyle_(false);
  this.deleteArea_ = Blockly.DELETE_AREA_NONE;
  this.wouldDeleteFrame_ = false;
  if (this.workspace_.trashcan) {
    this.workspace_.trashcan.setOpen_(false);
  }

  const jelly = this.jelly_;
  const roots = jelly && !droppedInDeleteArea ? Array.from(this.dragContainerGroup_.children) : [];
  this.moveOffDragSurface_();

  if (droppedInDeleteArea) {
    this.preDragState_ = null;
    this.capturedBlocks_ = null;
    this.dragDeltaX_ = 0;
    this.dragDeltaY_ = 0;
    this.deleteFrame_(true);
    return;
  }

  this.workspace_.getAudioManager().play('drop', 0.55, true);
  if (this.dragDeltaX_ || this.dragDeltaY_) {
    var group = Blockly.Events.getGroup();
    if (!group) Blockly.Events.setGroup(true);
    try {
      this.moveBy(this.dragDeltaX_, this.dragDeltaY_);
      this.render();
      this.resizeWorkspaceContents_();
      Blockly.Events.fire(new Blockly.Events.FrameChange(
          this, 'state', this.preDragState_, this.getStateForUndo_()));
    } finally {
      if (!group) Blockly.Events.setGroup(false);
    }
  }
  this.preDragState_ = null;

  if (roots.length) {
    // The drag layer used one workspace-space grip. Keep that same grip after
    // the border, scripts and notes return to their separate translated layers.
    const grip = new DOMPoint(jelly.anchor.x + this.dragDeltaX_, jelly.anchor.y + this.dragDeltaY_)
        .matrixTransform(this.workspace_.getCanvas().getScreenCTM());
    for (const root of roots) {
      if (getComputedStyle(root).display === 'none') continue;
      const anchor = grip.matrixTransform(root.getScreenCTM().inverse());
      Blockly.BlockDragger.landJelly_({...jelly, anchor}, root);
    }
  }
  this.dragDeltaX_ = 0;
  this.dragDeltaY_ = 0;
  this.capturedBlocks_ = null;
  this.isOnDragSurface_ = false;
};

/**
 * Update delete affordance while dragging this frame.
 * @param {!Event} e The most recent move/up event.
 * @private
 */
Blockly.Frame.prototype.updateDeleteDragState_ = function(e) {
  if (!this.workspace_ || typeof this.workspace_.isDeleteArea !== 'function') {
    return;
  }
  this.deleteArea_ = this.workspace_.isDeleteArea(e);
  this.wouldDeleteFrame_ = !this.isMinimized_ && !this.isLocked_ && this.deleteArea_ != Blockly.DELETE_AREA_NONE;
  this.setDeleteStyle_(this.wouldDeleteFrame_);

  if (this.workspace_.trashcan) {
    this.workspace_.trashcan.setOpen_(
        this.wouldDeleteFrame_ && this.deleteArea_ == Blockly.DELETE_AREA_TRASH);
  }
};

/**
 * Toggle delete cursor styling while dragging.
 * @param {boolean} enable True if frame would be deleted on drop.
 * @private
 */
Blockly.Frame.prototype.setDeleteStyle_ = function(enable) {
  if (!this.svgGroup_) {
    return;
  }
  if (enable) {
    Blockly.utils.addClass(this.svgGroup_, 'blocklyDraggingDelete');
  } else {
    Blockly.utils.removeClass(this.svgGroup_, 'blocklyDraggingDelete');
  }
};

/**
 * Toggle a stronger visual treatment while dragging this frame.
 * @param {boolean} enable True if drag visuals should be enabled.
 * @private
 */
Blockly.Frame.prototype.setDragVisual_ = function(enable) {
  if (!this.svgGroup_) {
    return;
  }
  // Mark this frame as being dragged
  if (enable) {
    Blockly.utils.addClass(this.svgGroup_, 'blocklyFrameDragging');
  } else {
    Blockly.utils.removeClass(this.svgGroup_, 'blocklyFrameDragging');
  }
};

/**
 * Move this frame to the drag surface for smooth dragging above overlays.
 * @return {boolean} True if moved to drag surface, false if it stayed on
 *     the normal workspace layer.
 * @private
 */
Blockly.Frame.prototype.moveToDragSurface_ = function() {
  this.dragContainerGroup_ = /** @type {!SVGGElement} */ (
    Blockly.utils.createSvgElement('g', {'class': 'blocklyFrameDragGroup'}, null));
  this.dragContainerGroup_.setAttribute('opacity', Blockly.Frame.DRAG_GHOST_OPACITY);

  // Move frame and captured top-level stacks under a single drag group.
  this.dragContainerGroup_.appendChild(this.svgGroup_);
  for (var i = 0, block; block = this.capturedBlocks_[i]; i++) {
    if (block && block.getSvgRoot) {
      var root = block.getSvgRoot();
      if (root && root.parentNode) {
        this.dragContainerGroup_.appendChild(root);
      }
    }
  }

  // Leave slots so the notes and lines return to their original layers.
  this.dragBubbleSlots_ = [];
  const moveToGroup = (root, before = null) => {
    const slot = document.createComment('frame drag');
    root.replaceWith(slot);
    this.dragContainerGroup_.insertBefore(root, before);
    this.dragBubbleSlots_.push({slot, root});
  };
  if (!this.isMinimized_) {
    this.forEachAttachedComment_(this.capturedBlocks_, comment => {
      if (!comment.isVisible()) return;
      const bubble = comment.bubble_;
      if (bubble instanceof Blockly.ScratchBubble) {
        moveToGroup(bubble.bubbleArrow_, this.svgGroup_.nextSibling);
      }
      moveToGroup(bubble.getSvgRoot());
    });
  }
  if (!this.dragSurface_ || this.dragSurface_.getCurrentBlock()) {
    this.workspace_.getCanvas().appendChild(this.dragContainerGroup_);
    return false;
  }
  this.dragSurface_.translateSurface(0, 0);
  this.dragSurface_.setBlocksAndShow(this.dragContainerGroup_);
  return true;
};

/**
 * Move this frame back from the drag surface to the frame canvas.
 * @private
 */
Blockly.Frame.prototype.moveOffDragSurface_ = function() {
  if (this.jelly_) {
    cancelAnimationFrame(this.jelly_.frame);
    this.dragContainerGroup_.removeAttribute('transform');
    this.jelly_ = null;
  }
  var blockCanvas = this.workspace_.getCanvas();
  if (this.isOnDragSurface_) {
    this.dragSurface_.clearAndHide(blockCanvas);
  }
  this.workspace_.svgFrameCanvas_.appendChild(this.svgGroup_);
  this.dragBubbleSlots_.forEach(({slot, root}) => {
    if (root.parentNode === this.dragContainerGroup_) slot.replaceWith(root);
    else slot.remove();
  });
  this.dragBubbleSlots_ = null;
  while (this.dragContainerGroup_.firstChild) {
    blockCanvas.appendChild(this.dragContainerGroup_.firstChild);
  }
  goog.dom.removeNode(this.dragContainerGroup_);
  this.dragContainerGroup_ = null;
  this.isOnDragSurface_ = false;
};

/**
 * Handle mousedown on the resize handle.
 * @param {!Event} e Mouse down event.
 * @private
 */
Blockly.Frame.prototype.onMouseDownResize_ = function(e) {
  if (Blockly.utils.isRightButton(e)) {
    return;
  }
  if (this.isLocked_) {
    return;
  }
  Blockly.hideChaff();
  
  this.isResizing_ = true;
  this.preResizeState_ = this.getStateForUndo_();
  this.startResizeX_ = e.clientX;
  this.startResizeY_ = e.clientY;
  
  this.onMouseMoveResizeWrapper_ = Blockly.bindEventWithChecks_(
      document, 'mousemove', this, this.onMouseMoveResize_);
  this.onMouseUpResizeWrapper_ = Blockly.bindEventWithChecks_(
      document, 'mouseup', this, this.onMouseUpResize_);
      
  e.stopPropagation();
  e.preventDefault();
};

/**
 * Handle mouse move while resizing the frame.
 * @param {!Event} e Mouse move event.
 * @private
 */
Blockly.Frame.prototype.onMouseMoveResize_ = function(e) {
  var dx = (e.clientX - this.startResizeX_) / this.workspace_.scale;
  var dy = (e.clientY - this.startResizeY_) / this.workspace_.scale;

  this.startResizeX_ = e.clientX;
  this.startResizeY_ = e.clientY;

  this.userRight_ += dx;
  this.userBottom_ += dy;
  this.userWidth_ = this.userRight_ - this.x;
  this.userHeight_ = this.userBottom_ - this.y;
  
  // Prevent the frame from becoming too small to interact with.
  this.userWidth_ = Math.max(this.userWidth_, 100);
  this.userHeight_ = Math.max(this.userHeight_, 50);
  this.userRight_ = this.x + this.userWidth_;
  this.userBottom_ = this.y + this.userHeight_;

  this.render();
};

/**
 * Handle mouseup to end resizing.
 * @private
 */
Blockly.Frame.prototype.onMouseUpResize_ = function() {
  this.isResizing_ = false;
  
  if (this.onMouseMoveResizeWrapper_) {
    Blockly.unbindEvent_(this.onMouseMoveResizeWrapper_);
    this.onMouseMoveResizeWrapper_ = null;
  }
  if (this.onMouseUpResizeWrapper_) {
    Blockly.unbindEvent_(this.onMouseUpResizeWrapper_);
    this.onMouseUpResizeWrapper_ = null;
  }

  if (this.preResizeState_) {
    var newState = this.getStateForUndo_();
    Blockly.Events.fire(new Blockly.Events.FrameChange(
        this, 'state', this.preResizeState_, newState));
    this.preResizeState_ = null;
  }

  this.resizeWorkspaceContents_();
};

/**
 * Toggle the minimized state of the frame, hiding or showing contained blocks.
 * @param {Event} e Mouse down event.
 * @param {boolean=} opt_skipEvent True to update state without firing a
 *     minimize change event.
 * @private
 */
Blockly.Frame.prototype.toggleMinimize_ = function(e, opt_skipEvent) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }

  var oldMinimized = this.isMinimized_;

  // Snapshot blocks before they are hidden.
  if (!this.isMinimized_) {
    this.minimizedBlocks_ = this.getBlocksInside_();
  }

  this.isMinimized_ = !this.isMinimized_;
  var visible = !this.isMinimized_;
  this.deleteButton_.style.display = visible ? '' : 'none';

  if (this.minimizedBlocks_) {
    this.forEachAttachedComment_(this.minimizedBlocks_, comment => comment.setFrameHidden(!visible));
    this.minimizedBlocks_.forEach(function(block) {
      // Safety check: block might have been deleted while minimized.
      if (block.workspace && typeof block.setVisible === 'function') {
        block.setVisible(visible);
      }
    });
  }

  if (this.isMinimized_) {
    this.oldHeight_ = this.height;
    this.height = Blockly.Frame.HEADER_HEIGHT;
    this.resizeHandle_.style.display = 'none';
  } else {
    this.height = this.oldHeight_ || 150;
    this.resizeHandle_.style.display = 'block';
    // Clear snapshot so the next minimize takes a fresh scan.
    this.minimizedBlocks_ = [];
  }

  this.render();
  this.resizeWorkspaceContents_();

  if (!opt_skipEvent && oldMinimized !== this.isMinimized_) {
    Blockly.Events.fire(new Blockly.Events.FrameChange(
        this, 'minimized', oldMinimized, this.isMinimized_));
  }
};

/**
 * Show a prompt to rename this frame.
 * @private
 */
Blockly.Frame.prototype.promptRename_ = function() {
  if (this.isLocked_) {
    return;
  }
  var oldTitle = this.title;
  var newTitle = prompt('Rename Group:', this.title);
  if (newTitle !== null) {
    this.setTitleFromUndo_(newTitle);
    Blockly.Events.fire(new Blockly.Events.FrameChange(
        this, 'title', oldTitle, newTitle));
  }
};

/**
 * Auto-fit the frame to contained blocks and record an undoable state change.
 * @private
 */
Blockly.Frame.prototype.autoFitAndRecord_ = function() {
  if (this.isLocked_ || this.isMinimized_) {
    return;
  }
  var oldState = this.getStateForUndo_();
  this.autoResizeToContents();
  this.resizeWorkspaceContents_();
  var newState = this.getStateForUndo_();
  Blockly.Events.fire(new Blockly.Events.FrameChange(
      this, 'state', oldState, newState));
};

/**
 * Clean up top-level script stacks inside this frame only.
 * @private
 */
Blockly.Frame.prototype.cleanUpScriptsInside_ = function() {
  if (this.isLocked_ || this.isMinimized_) {
    return;
  }

  var oldState = this.getStateForUndo_();
  var scriptStacks = [];
  var blocks = this.getBlocksInside_();
  for (var i = 0; i < blocks.length; i++) {
    var block = blocks[i];
    if (!block || block.getParent() || block.outputConnection) {
      continue;
    }
    scriptStacks.push(block);
  }
  if (!scriptStacks.length) {
    return;
  }

  scriptStacks.sort(function(a, b) {
    var aPos = a.getRelativeToSurfaceXY();
    var bPos = b.getRelativeToSurfaceXY();
    if (aPos.y !== bPos.y) {
      return aPos.y - bPos.y;
    }
    return aPos.x - bPos.x;
  });

  var existingGroup = Blockly.Events.getGroup();
  if (!existingGroup) {
    Blockly.Events.setGroup(true);
  }
  try {
    this.isInternalCleanup_ = true;

    var pad = 24;
    var spacing = 72;
    var cursorX = this.x + pad;
    var cursorY = this.y + Blockly.Frame.HEADER_HEIGHT + pad;

    // Keep ownership pinned while stacks are repositioned.
    if (!this.workspace_.blockFrameOwnership_) {
      this.workspace_.blockFrameOwnership_ = Object.create(null);
    }
    var ownership = this.workspace_.blockFrameOwnership_;
    for (i = 0; i < scriptStacks.length; i++) {
      ownership[scriptStacks[i].id] = this.id;
    }

    var projectedBottom = cursorY;
    for (i = 0; i < scriptStacks.length; i++) {
      projectedBottom += scriptStacks[i].getHeightWidth().height + spacing;
    }
    projectedBottom += pad;
    if (projectedBottom > this.y + this.height) {
      this.height = projectedBottom - this.y;
      this.userBottom_ = Math.max(this.userBottom_, this.y + this.height);
      this.userHeight_ = this.userBottom_ - this.y;
    }

    for (i = 0; i < scriptStacks.length; i++) {
      var stack = scriptStacks[i];
      var xy = stack.getRelativeToSurfaceXY();
      var dx = cursorX - xy.x;
      var dy = cursorY - xy.y;
      if (dx || dy) {
        stack.moveBy(dx, dy);
      }
      cursorY += stack.getHeightWidth().height + spacing;
    }

    this.autoResizeToContents();
    this.resizeWorkspaceContents_();

    var newState = this.getStateForUndo_();
    if ((oldState.x !== newState.x || oldState.y !== newState.y ||
        oldState.userRight !== newState.userRight ||
        oldState.userBottom !== newState.userBottom ||
        oldState.minimized !== newState.minimized)) {
      Blockly.Events.fire(new Blockly.Events.FrameChange(
          this, 'state', oldState, newState));
    }
  } finally {
    this.isInternalCleanup_ = false;
    if (!existingGroup) {
      Blockly.Events.setGroup(false);
    }
  }
};

/**
 * Show the frame context menu.
 * @param {!Event} e Mouse event.
 * @private
 */
Blockly.Frame.prototype.showContextMenu_ = function(e) {
  if (this.workspace_.options.readOnly) {
    return;
  }

  var insideBlocks = this.getBlocksInside_();
  var hasBlocks = insideBlocks.length > 0;
  var hasScriptStacks = false;
  if (hasBlocks) {
    for (var i = 0; i < insideBlocks.length; i++) {
      var insideBlock = insideBlocks[i];
      if (insideBlock && !insideBlock.getParent() && !insideBlock.outputConnection) {
        hasScriptStacks = true;
        break;
      }
    }
  }
  var menuOptions = [
    {
      text: this.isLocked_ ? 'Unlock Group' : 'Lock Group',
      enabled: true,
      callback: this.toggleLock_.bind(this)
    },
    {
      text: 'Rename',
      enabled: !this.isLocked_,
      callback: this.promptRename_.bind(this)
    },
    {
      text: this.isMinimized_ ? 'Expand Group' : 'Collapse Group',
      enabled: true,
      callback: this.toggleMinimize_.bind(this, null)
    },
    {
      text: 'Auto-Fit Group',
      enabled: hasBlocks && !this.isLocked_ && !this.isMinimized_,
      callback: this.autoFitAndRecord_.bind(this)
    },
    {
      text: 'Clean up Blocks in Group',
      enabled: hasScriptStacks && !this.isLocked_ && !this.isMinimized_,
      callback: this.cleanUpScriptsInside_.bind(this)
    },
    {
      text: 'Delete',
      enabled: !this.isLocked_ && !this.isMinimized_,
      callback: this.deleteFrame_.bind(this, false)
    }
  ];

  Blockly.ContextMenu.show(e, menuOptions, this.workspace_.RTL);
};

/**
 * @param {boolean} deleteContents Whether to delete the scripts along with the frame.
 * @private
 */
Blockly.Frame.prototype.deleteFrame_ = function(deleteContents) {
  if (this.isMinimized_ || this.isLocked_) return;
  var workspace = this.workspace_;
  var existingGroup = Blockly.Events.getGroup();
  if (!existingGroup) {
    Blockly.Events.setGroup(true);
  }

  try {
    Blockly.Events.fire(new Blockly.Events.FrameDelete(this));

    if (deleteContents) {
      var blocks = this.getBlocksInside_();
      for (var i = 0, block; block = blocks[i]; i++) {
        if (block.workspace) block.dispose();
      }
    }

    this.dispose();
    if (workspace && typeof workspace.resizeContents === 'function') {
      workspace.resizeContents();
    }
  } finally {
    if (!existingGroup) {
      Blockly.Events.setGroup(false);
    }
  }
};

/**
 * Handle mousedown on the delete icon.
 * @param {!Event} e Mouse down event.
 * @private
 */
Blockly.Frame.prototype.onDeleteMouseDown_ = function(e) {
  e.stopPropagation();
  e.preventDefault();
  this.deleteFrame_(false);
};

/**
 * Toggle locked state and record an undoable state change.
 * @private
 */
Blockly.Frame.prototype.toggleLock_ = function() {
  var oldLocked = this.isLocked_;
  this.isLocked_ = !this.isLocked_;
  Blockly.Events.fire(new Blockly.Events.FrameChange(
      this, 'locked', oldLocked, this.isLocked_));
};

/**
 * Queue a single frame render for the next animation tick.
 * @param {!Object=} opt_oldState Prior frame state to use for change events.
 * @private
 */
Blockly.Frame.prototype.queueWorkspaceRender_ = function(opt_oldState) {
  if (!this.pendingWorkspaceRenderOldState_) {
    this.pendingWorkspaceRenderOldState_ = opt_oldState || this.getStateForUndo_();
  }

  if (this.pendingWorkspaceRender_) {
    return;
  }

  this.pendingWorkspaceRender_ = true;
  var flush = this.flushQueuedWorkspaceRender_.bind(this);
  if (typeof requestAnimationFrame === 'function') {
    this.pendingRenderHandle_ = requestAnimationFrame(flush);
  } else {
    this.pendingRenderHandle_ = setTimeout(flush, 0);
  }
};

/**
 * Flush a queued frame render and emit state events if geometry changed.
 * @private
 */
Blockly.Frame.prototype.flushQueuedWorkspaceRender_ = function() {
  this.pendingWorkspaceRender_ = false;
  this.pendingRenderHandle_ = null;

  if (!this.workspace_ || !this.svgGroup_) {
    this.pendingWorkspaceRenderOldState_ = null;
    return;
  }

  var oldState = this.pendingWorkspaceRenderOldState_ || this.getStateForUndo_();
  this.pendingWorkspaceRenderOldState_ = null;

  this.render();
  var newState = this.getStateForUndo_();
  if ((oldState.x !== newState.x || oldState.y !== newState.y ||
      oldState.userRight !== newState.userRight ||
      oldState.userBottom !== newState.userBottom)) {
    // Keep workspace drag metrics in sync with frame-driven geometry changes.
    this.resizeWorkspaceContents_();
    Blockly.Events.fire(new Blockly.Events.FrameChange(
        this, 'state', oldState, newState));
  }
};

/**
 * Handle workspace changes to update the frame if blocks move nearby.
 * @param {!Blockly.Events.Abstract} e Change event.
 * @private
 */
Blockly.Frame.prototype.onWorkspaceChange_ = function(e) {
  if (this.isDragging_ || this.isResizing_ || this.isInternalCleanup_) {
    return;
  }

  if (!e || !e.type || (e.group && e.group === this.xmlLoadGroup_)) {
    return;
  }

  var isContentEvent = e.type === Blockly.Events.BLOCK_MOVE ||
      e.type === Blockly.Events.BLOCK_CHANGE ||
      e.type === Blockly.Events.BLOCK_CREATE ||
      e.type === Blockly.Events.BLOCK_DELETE ||
      (e.blockId && (e.type === Blockly.Events.COMMENT_CREATE ||
          e.type === Blockly.Events.COMMENT_MOVE || e.type === Blockly.Events.COMMENT_CHANGE));
  if (!isContentEvent) {
    return;
  }

  if (e.type === Blockly.Events.BLOCK_CHANGE) {
    // Most field/comment/disabled changes do not affect frame geometry.
    if (e.element !== 'collapsed' && e.element !== 'mutation') {
      return;
    }
  }

  var ownership = this.workspace_.blockFrameOwnership_;
  var wasOwnedByThisFrame = !!(ownership && e.blockId &&
      ownership[e.blockId] === this.id);

  var block = e.blockId ? this.workspace_.getBlockById(e.blockId) : null;
  if (e.type === Blockly.Events.BLOCK_DELETE) {
    if (wasOwnedByThisFrame) this.workspace_.setScriptFrame_(e.blockId, null);
  } else if (block && !block.isInsertionMarker() &&
      (e.type === Blockly.Events.BLOCK_MOVE || e.type === Blockly.Events.BLOCK_CREATE)) {
    if (block.getParent()) {
      if (wasOwnedByThisFrame) this.workspace_.setScriptFrame_(block.id, null);
    } else if ((wasOwnedByThisFrame || this.containsScriptHead_(block)) &&
        !Blockly.utils.hasClass(block.getSvgRoot(), 'blocklyDragging')) {
      var owner = this.workspace_.getFrameById(ownership[block.id]);
      if (!owner || (!owner.isMinimized_ && !owner.containsScriptHead_(block))) {
        var target = Blockly.Frame.dropTargetAt(this.workspace_, block, block.getRelativeToSurfaceXY());
        if (owner) owner.queueWorkspaceRender_(owner.getStateForUndo_());
        this.workspace_.setScriptFrame_(block.id, target);
        if (target) target.queueWorkspaceRender_(target.getStateForUndo_());
      }
    }
  }
  if (wasOwnedByThisFrame || (block && ownership[block.getRootBlock().id] === this.id)) {
    this.queueWorkspaceRender_(this.getStateForUndo_());
  }

};

Blockly.Frame.prototype.getMemberIds_ = function() {
  const owners = this.workspace_.blockFrameOwnership_;
  return Object.keys(owners).filter(id => owners[id] === this.id);
};

/**
 * Compute frame bounds that wrap the provided blocks and their visible comments.
 * @param {!Array.<!Blockly.BlockSvg>} blocks Top-level blocks in the frame.
 * @return {{x: number, y: number, width: number, height: number}} Wrapped
 *     bounds in workspace coordinates.
 * @private
 */
Blockly.Frame.prototype.getContentBounds_ = function(blocks) {
  var minX = Infinity;
  var minY = Infinity;
  var maxX = -Infinity;
  var maxY = -Infinity;
  var padding = Blockly.Frame.PADDING;
  var headerHeight = Blockly.Frame.HEADER_HEIGHT;

  blocks.forEach(block => {
    const {topLeft, bottomRight} = block.getBoundingRectangle(true);
    minX = Math.min(minX, topLeft.x);
    minY = Math.min(minY, topLeft.y);
    maxX = Math.max(maxX, bottomRight.x);
    maxY = Math.max(maxY, bottomRight.y);
  });

  return {
    x: minX - padding,
    y: minY - padding - headerHeight,
    width: (maxX - minX) + (padding * 2),
    height: (maxY - minY) + (padding * 2) + headerHeight
  };
};

/**
 * @param {!Blockly.BlockSvg} block The root of a script.
 * @return {boolean} Whether its starting corner lies inside the frame.
 * @private
 */
Blockly.Frame.prototype.containsScriptHead_ = function(block) {
  var xy = block.getRelativeToSurfaceXY();
  return this.isPointInside(xy.x, xy.y);
};

/**
 * Return a list of all top-level blocks within the frame's boundaries.
 * @return {!Array.<!Blockly.BlockSvg>} List of top-level blocks.
 * @private
 */
Blockly.Frame.prototype.getBlocksInside_ = function() {
  var inside = [];
  var blocks = this.workspace_.getTopBlocks(false);
  
  for (var i = 0, block; block = blocks[i]; i++) {
    if (typeof block.isInsertionMarker === 'function' &&
        block.isInsertionMarker()) {
      continue;
    }
    // Skip blocks currently being dragged — their in-flight position must
    // not distort the frame's bounds or trigger ownership changes.
    if (block.svgGroup_ &&
        Blockly.utils.hasClass(block.svgGroup_, 'blocklyDragging')) {
      continue;
    }
    if (this.workspace_.blockFrameOwnership_[block.id] === this.id) {
      inside.push(block);
    }
  }
  return inside;
};
