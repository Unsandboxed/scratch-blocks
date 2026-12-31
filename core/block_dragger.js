/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2017 Google Inc.
 * https://developers.google.com/blockly/
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * @fileoverview Methods for dragging a block visually.
 * @author fenichel@google.com (Rachel Fenichel)
 */

import goog from '../closure-library/closure/goog/base.js';
import Blockly from './blockly_namespace.js';
import './block_animations.js';
import './block_events.js';
import './scratch_events.js';
import './insertion_marker_manager.js';
import '../closure-library/closure/goog/math/coordinate.js';
import '../closure-library/closure/goog/asserts/asserts.js';

/**
 * Class for a block dragger.  It moves blocks around the workspace when they
 * are being dragged by a mouse or touch.
 * @param {!Blockly.BlockSvg} block The block to drag.
 * @param {!Blockly.WorkspaceSvg} workspace The workspace to drag on.
 * @constructor
 */
Blockly.BlockDragger = function(block, workspace) {
  /**
   * The top block in the stack that is being dragged.
   * @type {!Blockly.BlockSvg}
   * @private
   */
  this.draggingBlock_ = block;

  /**
   * The workspace on which the block is being dragged.
   * @type {!Blockly.WorkspaceSvg}
   * @private
   */
  this.workspace_ = workspace;

  /**
   * Object that keeps track of connections on dragged blocks.
   * @type {!Blockly.InsertionMarkerManager}
   * @private
   */
  this.draggedConnectionManager_ = new Blockly.InsertionMarkerManager(
      this.draggingBlock_);

  /**
   * Which delete area the mouse pointer is over, if any.
   * One of {@link Blockly.DELETE_AREA_TRASH},
   * {@link Blockly.DELETE_AREA_TOOLBOX}, or {@link Blockly.DELETE_AREA_NONE}.
   * @type {?number}
   * @private
   */
  this.deleteArea_ = null;

  /**
   * Whether the block would be deleted if dropped immediately.
   * @type {boolean}
   * @private
   */
  this.wouldDeleteBlock_ = false;

  /**
   * Whether the currently dragged block is outside of the workspace. Keep
   * track so that we can fire events only when this changes.
   * @type {boolean}
   * @private
   */
  this.wasOutside_ = false;
  this.soundPreviewConnection_ = null;
  this.previewSoundTimer_ = null;

  /**
   * The location of the top left corner of the dragging block at the beginning
   * of the drag in workspace coordinates.
   * @type {!goog.math.Coordinate}
   * @private
   */
  this.startXY_ = this.draggingBlock_.getRelativeToSurfaceXY();

  /**
   * A list of all of the icons (comment, warning, and mutator) that are
   * on this block and its descendants.  Moving an icon moves the bubble that
   * extends from it if that bubble is open.
   * @type {Array.<!Object>}
   * @private
   */
  this.dragIconData_ = Blockly.BlockDragger.initIconData_(block);

  /**
   * Blocks whose extendable tail state should be managed for this drag.
   * @type {!Array<!Blockly.BlockSvg>}
   * @private
   */
  this.autoExtendCandidates_ = [];

  /**
   * Whether the auto-extend modifier key is currently pressed.
   * Updated during drag events.
   * @type {boolean}
   * @private
   */
  this.autoExtendModifierPressed_ = false;
};

/**
 * Whether reporter-style auto-extension is enabled.
 * Reporter-style hosts are blocks that use extendDefinitions_/argumentIds_.
 * @type {boolean}
 */
Blockly.BlockDragger.AUTO_EXTEND_REPORTERS = true;

/**
 * Whether branch-style auto-extension is enabled.
 * Branch-style hosts are mutators that expose branchStates_/handlePlus_.
 * @type {boolean}
 */
Blockly.BlockDragger.AUTO_EXTEND_BRANCHES = true;

/**
 * Whether auto-extension requires holding CTRL while dragging.
 * @type {boolean}
 */
Blockly.BlockDragger.AUTO_EXTEND_REQUIRE_CTRL_KEY = true;

/**
 * Sever all links from this object.
 * @package
 */
Blockly.BlockDragger.prototype.dispose = function() {
  this.setFrameDropTarget_(null);
  clearTimeout(this.previewSoundTimer_);
  this.stopJelly_();
  this.draggingBlock_ = null;
  this.workspace_ = null;
  this.startWorkspace_ = null;
  this.dragIconData_.length = 0;
  this.autoExtendCandidates_.length = 0;

  if (this.draggedConnectionManager_) {
    this.draggedConnectionManager_.dispose();
    this.draggedConnectionManager_ = null;
  }
};

/**
 * Make a list of all of the icons (comment, warning, and mutator) that are
 * on this block and its descendants.  Moving an icon moves the bubble that
 * extends from it if that bubble is open.
 * @param {!Blockly.BlockSvg} block The root block that is being dragged.
 * @return {!Array.<!Object>} The list of all icons and their locations.
 * @private
 */
Blockly.BlockDragger.initIconData_ = function(block) {
  // Build a list of icons that need to be moved and where they started.
  var dragIconData = [];
  var descendants = block.getDescendants(false);
  for (var i = 0, descendant; descendant = descendants[i]; i++) {
    var icons = descendant.getIcons();
    for (var j = 0; j < icons.length; j++) {
      var data = {
        // goog.math.Coordinate with x and y properties (workspace coordinates).
        location: icons[j].getIconLocation(),
        // Blockly.Icon
        icon: icons[j]
      };
      dragIconData.push(data);
    }
  }
  return dragIconData;
};

/**
 * Start dragging a block.  This includes moving it to the drag surface.
 * @param {!goog.math.Coordinate} currentDragDeltaXY How far the pointer has
 *     moved from the position at mouse down, in pixel units.
 * @package
 */
Blockly.BlockDragger.prototype.startBlockDrag = function(currentDragDeltaXY) {
  if (!Blockly.Events.getGroup()) {
    Blockly.Events.setGroup(true);
  }
  this.dragEventGroup_ = Blockly.Events.getGroup();

  this.workspace_.setResizesEnabled(false);
  var root = this.draggingBlock_.getSvgRoot();
  var mode = Blockly.FeatureFlags.jellyBlocksMode;
  this.jellyEnabled_ = mode === 'subtle' || mode === 'violence';
  if (this.jellyEnabled_ && root.getAnimations) {
    root.getAnimations().forEach(function(animation) {
      if (animation.id == 'blockly-jelly-landing') animation.cancel();
    });
  }
  Blockly.BlockAnimations.disconnectUiStop();
  this.autoExtendModifierPressed_ = false;

  this.autoExtendCandidates_ = [];
  this.registerAutoExtendCandidateForDrag_(this.draggingBlock_);

  var parentBeforeUnplug = this.draggingBlock_.getParent();
  if (this.draggingBlock_.getParent()) {
    this.draggingBlock_.unplug();
    var delta = this.pixelsToWorkspaceUnits_(currentDragDeltaXY);
    var newLoc = goog.math.Coordinate.sum(this.startXY_, delta);

    this.draggingBlock_.translate(newLoc.x, newLoc.y);
  }
  this.registerAutoExtendCandidateForDrag_(parentBeforeUnplug);
  this.draggingBlock_.setDragging(true);

  // For future consideration: we may be able to put moveToDragSurface inside
  // the block dragger, which would also let the block not track the block drag
  // surface.
  this.draggingBlock_.moveToDragSurface_();
  if (this.jellyEnabled_ && this.draggingBlock_.useDragSurface_) {
    this.noteLayers_ = [];
    for (const {icon} of this.dragIconData_) {
      if (!(icon.bubble_ instanceof Blockly.ScratchBubble)) continue;
      for (const node of [icon.bubble_.bubbleArrow_, icon.bubble_.getSvgRoot()]) {
        node.getAnimations?.().forEach(animation => {
          if (animation.id === 'blockly-jelly-landing') animation.cancel();
        });
        // Keep connectors behind blocks and notes in their own layer.
        const layer = Blockly.utils.createSvgElement('g', {}, null);
        node.replaceWith(layer);
        layer.appendChild(node);
        this.noteLayers_.push(layer);
      }
    }
  }

  if (parentBeforeUnplug) {
    Blockly.BlockAnimations.disconnectUiEffect(this.draggingBlock_);
  } else {
    this.workspace_.getAudioManager().play('disconnect', undefined, true);
  }

  var toolbox = this.workspace_.getToolbox();
  if (toolbox) {
    var style = this.draggingBlock_.isDeletable() ? 'blocklyToolboxDelete' :
        'blocklyToolboxGrab';
    toolbox.addStyle(style);
  }
};

/**
 * Execute a step of block dragging, based on the given event.  Update the
 * display accordingly.
 * @param {!Event} e The most recent move event.
 * @param {!goog.math.Coordinate} currentDragDeltaXY How far the pointer has
 *     moved from the position at the start of the drag, in pixel units.
 * @package
 * @return {boolean} True if the event should be propagated, false if not.
 */
Blockly.BlockDragger.prototype.dragBlock = function(e, currentDragDeltaXY) {
  var delta = this.pixelsToWorkspaceUnits_(currentDragDeltaXY);
  this.deleteArea_ = this.workspace_.isDeleteArea(e);
  var isOutside = !this.workspace_.isInsideBlocksArea(e);
  this.draggedConnectionManager_.update(delta, this.deleteArea_, isOutside);
  // Snap the drawing, not the pointer used to find or leave a wrap.
  delta.x = this.draggedConnectionManager_.alignWrapPreviewX(this.startXY_.x + delta.x) - this.startXY_.x;
  var position = goog.math.Coordinate.sum(this.startXY_, delta);
  this.draggingBlock_.moveDuringDrag(position);
  this.dragIcons_(delta);
  this.autoExtendModifierPressed_ = !!(e && e.ctrlKey);

  var previewClosestConnection = this.getClosestPreviewConnection_();
  if (!isOutside && !this.deleteArea_ && this.workspace_.frames_?.length) {
    this.previewFrameDrop_(position, previewClosestConnection);
  } else {
    this.setFrameDropTarget_(null);
  }
  var soundPreview = isOutside ? null : previewClosestConnection;
  if (soundPreview !== this.soundPreviewConnection_) {
    clearTimeout(this.previewSoundTimer_);
    this.soundPreviewConnection_ = soundPreview;
    if (soundPreview) {
      // Ignore slots the pointer only sweeps across on the way to its target.
      this.previewSoundTimer_ = setTimeout(() => {
        this.workspace_.getAudioManager().play('insertion-marker', 0.55, true);
      }, 32);
    }
  }
  this.maybeRegisterPreviewAutoExtendCandidate_(previewClosestConnection);
  this.maybeAutoExtendTailFromGeneralProximity_(previewClosestConnection);
  this.maybeAutoExtendTailFromPreviewConnection_(previewClosestConnection);

  if (isOutside !== this.wasOutside_) {
    this.fireDragOutsideEvent_(isOutside);
    this.wasOutside_ = isOutside;
  }

  this.updateCursorDuringBlockDrag_(isOutside);
  if (this.jellyEnabled_ && this.draggingBlock_.useDragSurface_) {
    this.jelly_ = Blockly.BlockDragger.updateJelly_(this.jelly_,
        this.workspace_.getBlockDragSurface().getGroup(), e, currentDragDeltaXY);
    if (this.jelly_ && this.noteLayers_.length) {
      this.jelly_.noteLayers = this.noteLayers_;
      this.jelly_.noteGrip = {x: position.x + this.jelly_.anchor.x, y: position.y + this.jelly_.anchor.y};
    }
  } else {
    this.stopJelly_();
  }
  return isOutside;
};

Blockly.BlockDragger.prototype.setFrameDropTarget_ = function(target) {
  if (target === this.frameDropTarget_) return;
  if (this.frameDropTarget_?.svgGroup_) {
    this.frameDropTarget_.svgGroup_.classList.remove('blocklyFrameDropTarget');
    this.frameDropTarget_.previewDropBounds(null);
  }
  this.frameDropTarget_ = target;
};

Blockly.BlockDragger.prototype.previewFrameDrop_ = function(position, closest) {
  const block = this.draggingBlock_;
  let target, stack;
  if (closest) {
    const manager = this.draggedConnectionManager_;
    const marker = manager.markerConnection_;
    if (marker) {
      // Wrapping or inserting above a stack can temporarily make its root a marker.
      for (let parent = closest.sourceBlock_; parent && !target; parent = parent.getParent()) {
        target = this.workspace_.getFrameById(this.workspace_.blockFrameOwnership_[parent.id]);
      }
      stack = marker.sourceBlock_.getRootBlock();
      position = {x: this.startXY_.x + marker.x_ - manager.localConnection_.x_,
        y: this.startXY_.y + marker.y_ - manager.localConnection_.y_};
    }
  } else {
    target = Blockly.Frame.dropTargetAt(this.workspace_, block, position);
  }
  this.setFrameDropTarget_(target && !target.isLocked_ && !target.isMinimized_ ? target : null);
  if (!this.frameDropTarget_) return;
  target.svgGroup_.classList.toggle('blocklyFrameDropTarget', !closest);
  const size = block.getHeightWidth();
  const left = position.x - (block.RTL ? size.width : 0);
  const bounds = {left, right: left + size.width, top: position.y, bottom: position.y + size.height};
  if (stack) {
    const {topLeft, bottomRight} = stack.getBoundingRectangle();
    bounds.left = Math.min(bounds.left, topLeft.x);
    bounds.right = Math.max(bounds.right, bottomRight.x);
    bounds.top = Math.min(bounds.top, topLeft.y);
    bounds.bottom = Math.max(bounds.bottom, bottomRight.y);
  }
  const edgeDistance = Math.min(position.x - target.x, target.x + target.width - position.x,
      position.y - target.y, target.y + target.height - position.y) * this.workspace_.scale;
  target.previewDropBounds(bounds, !closest && edgeDistance < Blockly.DRAG_RADIUS * 2);
};

Blockly.BlockDragger.updateJelly_ = function(state, group, e, delta, pivot) {
  if (!state) {
    var pointer = e.changedTouches ? e.changedTouches[0] : e;
    var matrix = group.getScreenCTM();
    if (!matrix || !pointer || !isFinite(pointer.clientX) || !isFinite(pointer.clientY)) return;
    var anchor = new DOMPoint(pointer.clientX, pointer.clientY).matrixTransform(matrix.inverse());
    // Treat the stack as one mass. Measure its lever arm from the grip only once.
    var bounds = group.getBBox();
    var armX = (bounds.x + bounds.width / 2 - anchor.x) * matrix.a;
    var armY = (bounds.y + bounds.height / 2 - anchor.y) * matrix.d;
    if (Math.hypot(armX, armY) < 12) armY += bounds.height * matrix.d / 2;
    var armSquared = Math.max(36 * 36, armX * armX + armY * armY);
    state = {
      group: group, anchor: pivot || anchor, lastX: delta.x, lastY: delta.y,
      subtle: Blockly.FeatureFlags.jellyBlocksMode === 'subtle',
      armX: armX / armSquared, armY: armY / armSquared,
      x: 0, y: 0, vx: 0, vy: 0, frame: 0
    };
  }
  var dx = delta.x - state.lastX;
  var dy = delta.y - state.lastY;
  state.lastX = delta.x;
  state.lastY = delta.y;
  if (!dx && !dy) return state;
  // Move the grip, not the mass. Project its signed lag onto the two strain axes.
  state.x -= dx * state.armX - dy * state.armY;
  state.y -= dx * state.armY + dy * state.armX;
  if (state.frame) return state;

  var lastTime = performance.now();
  function step(time) {
    var dt = Math.max(0, time - lastTime);
    lastTime += dt;
    Blockly.BlockDragger.advanceJelly_(state, dt / 1000);
    if (Math.hypot(state.x, state.y) < 0.001 && Math.hypot(state.vx, state.vy) < 0.02) {
      state.x = state.y = state.vx = state.vy = 0;
      state.group.removeAttribute('transform');
      state.noteLayers?.forEach(layer => layer.removeAttribute('transform'));
      state.frame = 0;
      return;
    }
    state.group.setAttribute('transform', Blockly.BlockDragger.jellyMatrix_(state));
    if (state.noteLayers) {
      const matrix = Blockly.BlockDragger.jellyMatrix_(state, state.noteGrip);
      state.noteLayers.forEach(layer => layer.setAttribute('transform', matrix));
    }
    state.frame = requestAnimationFrame(step);
  }
  state.frame = requestAnimationFrame(step);
  return state;
};

Blockly.BlockDragger.advanceJelly_ = function(s, seconds) {
  // Exact damped spring step, independent of refresh rate (including a skipped frame).
  var damping = s.subtle ? 18 : 9;
  var decay = Math.exp(-damping * seconds);
  var cos = Math.cos(23 * seconds) * decay;
  var sin = Math.sin(23 * seconds) * decay / 23;
  var x = s.x;
  var y = s.y;
  s.x = (cos + damping * sin) * x + sin * s.vx;
  s.y = (cos + damping * sin) * y + sin * s.vy;
  s.vx = (cos - damping * sin) * s.vx - (23 * 23 + damping * damping) * sin * x;
  s.vy = (cos - damping * sin) * s.vy - (23 * 23 + damping * damping) * sin * y;
};

Blockly.BlockDragger.jellyMatrix_ = function(state, anchor = state.anchor) {
  // Compress across the stretch axis to preserve area and keep the grab point still.
  var gain = (state.subtle ? 0.15 : 1) / Math.max(1, Math.hypot(state.x, state.y) / 0.33);
  var x = state.x * gain;
  var y = state.y * gain;
  var base = Math.sqrt(1 + x * x + y * y);
  var a = base + x;
  var d = base - x;
  return 'matrix(' + [a, y, y, d, (1 - a) * anchor.x - y * anchor.y,
      (1 - d) * anchor.y - y * anchor.x].join(',') + ')';
};

Blockly.BlockDragger.landJelly_ = function(state, root) {
  if (!root || !root.animate) return;
  if (!state.x && !state.y && !state.vx && !state.vy) state.vx = 1.8;
  // Continue the same spring on the placed block without a JS frame loop after release.
  var frames = [];
  var steps = state.subtle ? 15 : 30;
  for (var i = 0; i < steps; i++) {
    frames.push({transform: Blockly.BlockDragger.jellyMatrix_(state)});
    Blockly.BlockDragger.advanceJelly_(state, 0.025);
  }
  frames.push({transform: 'matrix(1,0,0,1,0,0)'});
  root.animate(frames, {duration: steps * 25, composite: 'add', id: 'blockly-jelly-landing'});
};

Blockly.BlockDragger.prototype.stopJelly_ = function() {
  this.noteLayers_?.forEach(layer => layer.replaceWith(...layer.childNodes));
  this.noteLayers_ = null;
  if (!this.jelly_) return;
  cancelAnimationFrame(this.jelly_.frame);
  this.jelly_.group.removeAttribute('transform');
  this.jelly_ = null;
};

/**
 * Whether auto-extension is currently allowed for this drag step.
 * @return {boolean} True when modifier requirements are satisfied.
 * @private
 */
Blockly.BlockDragger.prototype.shouldAllowAutoExtendNow_ = function() {
  if (!Blockly.BlockDragger.AUTO_EXTEND_REQUIRE_CTRL_KEY) {
    return true;
  }
  return !!this.autoExtendModifierPressed_;
};

/**
 * Finish a block drag and put the block back on the workspace.
 * @param {!Event} e The mouseup/touchend event.
 * @param {!goog.math.Coordinate} currentDragDeltaXY How far the pointer has
 *     moved from the position at the start of the drag, in pixel units.
 * @package
 */
Blockly.BlockDragger.prototype.endBlockDrag = function(e, currentDragDeltaXY) {
  // Delayed workspace events can change the active group while a preview is held.
  Blockly.Events.setGroup(this.dragEventGroup_);
  // Make sure internal state is fresh.
  this.dragBlock(e, currentDragDeltaXY);
  var frameTarget = this.frameDropTarget_;
  clearTimeout(this.previewSoundTimer_);
  var jelly = this.jelly_;
  const notes = this.noteLayers_?.map(layer => layer.firstElementChild).filter(Boolean);
  this.stopJelly_();
  this.dragIconData_ = [];
  var isOutside = this.wasOutside_;
  this.fireEndDragEvent_(isOutside);
  this.draggingBlock_.setMouseThroughStyle(false);

  Blockly.BlockAnimations.disconnectUiStop();

  var delta = this.pixelsToWorkspaceUnits_(currentDragDeltaXY);
  var newLoc = goog.math.Coordinate.sum(this.startXY_, delta);
  // Keep blocks on the drag surface while deleting so the disposal animation
  // renders above the flyout/toolbox layer.
  if (!this.wouldDeleteBlock_) {
    this.draggingBlock_.moveOffDragSurface_(newLoc);
  }

  // Scratch-specific: note possible illegal definition deletion for rollback below.
  var isDeletingProcDef = this.wouldDeleteBlock_ &&
      (this.draggingBlock_.type == Blockly.PROCEDURES_DEFINITION_BLOCK_TYPE);
  if (isDeletingProcDef) {
    var procCodeBeingDeleted = this.draggingBlock_.getInput('custom_block').connection.targetBlock().getProcCode();
  }

  var deleted = this.maybeDeleteBlock_();
  if (deleted) {
    var blockDragSurface = this.workspace_.getBlockDragSurface();
    if (blockDragSurface) {
      // Allow delete UI animation to complete before clearing drag surface.
      goog.Timer.callOnce(function() {
        blockDragSurface.clearAndHide();
      }, 180);
    }
  }
  if (!deleted) {
    // These are expensive and don't need to be done if we're deleting.
    this.draggingBlock_.moveConnections_(delta.x, delta.y);
    this.draggingBlock_.setDragging(false);
    this.fireMoveEvent_();
    var willConnect = this.draggedConnectionManager_.wouldConnectBlock();
    if (willConnect) {
      // Applying connections also rerenders the relevant blocks.
      var connection = this.draggedConnectionManager_.applyConnections();
      if (jelly && connection) {
        // The connected notch may belong to a child at the far end of the dragged stack.
        var origin = this.draggingBlock_.getRelativeToSurfaceXY();
        jelly.anchor = new goog.math.Coordinate(connection.x_ - origin.x, connection.y_ - origin.y);
      }
    } else {
      this.draggingBlock_.render();
      if (!isOutside) this.workspace_.getAudioManager().play('drop', undefined, true);
    }
    if (frameTarget) frameTarget.acceptScriptDrop(this.draggingBlock_.getRootBlock());
    var reconcileBlocks = this.getAutoExtendedBlocksForReconcile_();
    this.maybeRetractUnusedAutoTailAfterDrag_();
    this.scheduleAutoExtendedTailShadowReconcile_(reconcileBlocks);
    this.draggingBlock_.scheduleSnapAndBump();
    if (jelly && !isOutside) {
      const root = this.draggingBlock_.getSvgRoot();
      if (notes?.length) {
        const grip = new DOMPoint(jelly.anchor.x, jelly.anchor.y).matrixTransform(root.getScreenCTM());
        for (const node of notes) {
          if (!node.isConnected) continue;
          const anchor = grip.matrixTransform(node.getScreenCTM().inverse());
          Blockly.BlockDragger.landJelly_({...jelly, anchor}, node);
        }
      }
      Blockly.BlockDragger.landJelly_(jelly, root);
    }
  }

  this.clearAutoExtendDragState_();
  this.setFrameDropTarget_(null);
  this.workspace_.setResizesEnabled(true);

  var toolbox = this.workspace_.getToolbox();
  if (toolbox) {
    var style = this.draggingBlock_.isDeletable() ? 'blocklyToolboxDelete' :
        'blocklyToolboxGrab';
    toolbox.removeStyle(style);
  }
  Blockly.Events.setGroup(false);

  if (isOutside) {
    var ws = this.workspace_;
    // Reset a drag to outside of scratch-blocks
    setTimeout(function() {
      ws.undo();
    });
  }

  // Scratch-specific: roll back deletes that create call blocks with defines.
  // Have to wait for connections to be re-established, so put in setTimeout.
  // Only do this if we deleted a proc def.
  if (isDeletingProcDef) {
    var ws = this.workspace_;
    setTimeout(function() {
      var allBlocks = ws.getAllBlocks();
      for (var i = 0; i < allBlocks.length; i++) {
        var block = allBlocks[i];
        if (block.type == Blockly.PROCEDURES_CALL_BLOCK_TYPE) {
          var procCode = block.getProcCode();
          // Check for call blocks with no associated define block.
          if (procCode === procCodeBeingDeleted) {
            alert(Blockly.Msg.PROCEDURE_USED);
            ws.undo();
            return; // There can only be one define deletion at a time.
          }
        }
      }
      if (!Blockly.Procedures.vmCanDeleteDefinitionCallback_(procCodeBeingDeleted, true)) {
        alert(Blockly.Msg.PROCEDURE_USED);
        ws.undo();
        return; // There can only be one define deletion at a time.
      }
      ws.deleteGlobalProcedureMutationByProccode(procCodeBeingDeleted);
      // The proc deletion was valid, update the toolbox.
      ws.refreshToolboxSelection_();
    });
  }
};

/**
 * Whether this block supports modern extendable tail mutation operations.
 * @param {!Blockly.BlockSvg} block The block to test.
 * @return {boolean} True if the block supports auto tail extension.
 * @private
 */
Blockly.BlockDragger.prototype.isAutoExtendCandidate_ = function(block) {
  var reporterEnabled = Blockly.BlockDragger.AUTO_EXTEND_REPORTERS;
  var branchEnabled = Blockly.BlockDragger.AUTO_EXTEND_BRANCHES;

  return !!((reporterEnabled && this.isReporterAutoExtendCandidate_(block)) ||
      (branchEnabled && this.isBranchAutoExtendCandidate_(block)));
};

/**
 * Whether this block supports reporter-style tail mutation operations.
 * @param {!Blockly.BlockSvg} block The block to test.
 * @return {boolean} True if the block supports reporter auto-extension.
 * @private
 */
Blockly.BlockDragger.prototype.isReporterAutoExtendCandidate_ = function(block) {
  return !!(block &&
      block.extendDefinitions_ &&
      Array.isArray(block.argumentIds_) &&
      typeof block.insertInputsAtIndex === 'function');
};

/**
 * Whether this block supports branch-level plus/minus mutation operations.
 * @param {!Blockly.BlockSvg} block The block to test.
 * @return {boolean} True if the block supports branch auto-extension.
 * @private
 */
Blockly.BlockDragger.prototype.isBranchAutoExtendCandidate_ = function(block) {
  return !!(block &&
      Array.isArray(block.branchStates_) &&
      Array.isArray(block.argumentIds_) &&
      typeof block.handlePlus_ === 'function' &&
      typeof block.handleMinus_ === 'function');
};

/**
 * Whether a target block should count as a real occupied tail target.
 * @param {?Blockly.BlockSvg} target The connected target block.
 * @return {boolean} True when target is non-shadow and not an insertion marker.
 * @private
 */
Blockly.BlockDragger.prototype.isRealTailTarget_ = function(target) {
  if (!target) {
    return false;
  }
  if (target.isShadow && target.isShadow()) {
    return false;
  }
  if (target.isInsertionMarker && target.isInsertionMarker()) {
    return false;
  }
  return true;
};

/**
 * Whether a block is in the currently dragged stack.
 * @param {?Blockly.BlockSvg} block The block to test.
 * @return {boolean} True if the block is the dragged block or one of its descendants.
 * @private
 */
Blockly.BlockDragger.prototype.isInDraggedStack_ = function(block) {
  if (!block || !this.draggingBlock_) {
    return false;
  }
  return block === this.draggingBlock_ || block.getRootBlock() === this.draggingBlock_;
};

/**
 * Get the real (non-shadow) block connected to the current last dynamic input.
 * @param {!Blockly.BlockSvg} block The block to inspect.
 * @return {?Blockly.BlockSvg} Connected non-shadow block, or null.
 * @private
 */
Blockly.BlockDragger.prototype.getLastRealTailTarget_ = function(block) {
  var argumentIds = block.argumentIds_ || [];
  if (!argumentIds.length) {
    return null;
  }

  var input = block.getInput(argumentIds[argumentIds.length - 1]);
  if (!input || !input.connection) {
    return null;
  }

  var target = input.connection.targetBlock();
  return this.isRealTailTarget_(target) ? target : null;
};

/**
 * Get the currently previewed closest connection from the insertion marker manager.
 * @return {?Blockly.RenderedConnection} Closest preview connection, if any.
 * @private
 */
Blockly.BlockDragger.prototype.getClosestPreviewConnection_ = function() {
  return this.draggedConnectionManager_ ?
      (this.draggedConnectionManager_.closestConnection_ || null) : null;
};

/**
 * If a preview targets an extendable block, ensure it is tracked for this drag.
 * @param {?Blockly.RenderedConnection} previewConnection The preview connection.
 * @private
 */
Blockly.BlockDragger.prototype.maybeRegisterPreviewAutoExtendCandidate_ = function(previewConnection) {
  if (!previewConnection || !previewConnection.sourceBlock_) {
    return;
  }
  if (previewConnection.sourceBlock_.isInsertionMarker &&
      previewConnection.sourceBlock_.isInsertionMarker()) {
    return;
  }
  if (this.isInDraggedStack_(previewConnection.sourceBlock_)) {
    return;
  }
  this.registerAutoExtendCandidateForDrag_(previewConnection.sourceBlock_);
};

/**
 * Whether a connection maps to the host block's current last dynamic input.
 * @param {!Blockly.BlockSvg} block The host block.
 * @param {!Blockly.RenderedConnection} connection The candidate connection.
 * @return {boolean} True when the connection belongs to the last dynamic socket.
 * @private
 */
Blockly.BlockDragger.prototype.isLastDynamicInputConnection_ = function(block, connection) {
  if (!this.isAutoExtendCandidate_(block) || !connection) {
    return false;
  }
  var argumentIds = block.argumentIds_ || [];
  if (!argumentIds.length) {
    return false;
  }
  var input = block.getInput(argumentIds[argumentIds.length - 1]);
  return !!(input && input.connection && input.connection === connection);
};

/**
 * Whether a host block is eligible for one-shot auto-extension this drag.
 * Must have a non-shadow block in its current last dynamic input.
 * @param {!Blockly.BlockSvg} hostBlock The extendable host block.
 * @return {boolean} True if the host should auto-extend now.
 * @private
 */
Blockly.BlockDragger.prototype.shouldAutoExtendHostBlock_ = function(hostBlock) {
  return !!(this.isAutoExtendCandidate_(hostBlock) &&
  !(hostBlock.isInsertionMarker && hostBlock.isInsertionMarker()) &&
  !this.isInDraggedStack_(hostBlock) &&
      !hostBlock.autoExtendDidInsert_ &&
      this.getLastRealTailTarget_(hostBlock));
};

/**
 * Perform one auto-extension step on a host block.
 * @param {!Blockly.BlockSvg} hostBlock The block to extend.
 * @return {number} Number of dynamic ids added (at least 1 when shape changed).
 * @private
 */
Blockly.BlockDragger.prototype.autoExtendHostBlock_ = function(hostBlock) {
  if (!this.isAutoExtendCandidate_(hostBlock)) {
    return 0;
  }

  if (hostBlock.extendDefinitions_ && typeof hostBlock.insertInputsAtIndex === 'function') {
    var beforeLen = hostBlock.argumentIds_.length;
    hostBlock.insertInputsAtIndex(hostBlock.argumentIds_.length + 1, {});
    return hostBlock.argumentIds_.length - beforeLen;
  }

  if (this.isBranchAutoExtendCandidate_(hostBlock)) {
    var beforeIdsLen = hostBlock.argumentIds_.length;
    var beforeTailKind = null;
    if (Array.isArray(hostBlock.branchKinds_) && hostBlock.branchKinds_.length) {
      beforeTailKind = hostBlock.branchKinds_[hostBlock.branchKinds_.length - 1];
    }
    var beforeMutation = null;
    if (typeof hostBlock.mutationToDom === 'function') {
      beforeMutation = Blockly.Xml.domToText(hostBlock.mutationToDom());
    }

    hostBlock.handlePlus_();
    var branchSteps = 1;

    // For branch mutators that use collapsible tail toggling, a single plus can
    // switch tail kind (e.g., end<->proceed). If a second plus restores the
    // prior tail kind, keep it so auto-extend behaves like grouped insertion.
    var tailAfterOne = null;
    if (Array.isArray(hostBlock.branchKinds_) && hostBlock.branchKinds_.length) {
      tailAfterOne = hostBlock.branchKinds_[hostBlock.branchKinds_.length - 1];
    }
    if (beforeTailKind !== null && tailAfterOne !== beforeTailKind) {
      hostBlock.handlePlus_();
      var tailAfterTwo = null;
      if (Array.isArray(hostBlock.branchKinds_) && hostBlock.branchKinds_.length) {
        tailAfterTwo = hostBlock.branchKinds_[hostBlock.branchKinds_.length - 1];
      }
      if (tailAfterTwo === beforeTailKind) {
        branchSteps = 2;
      } else {
        // Not a collapsible-tail toggle pair; keep the original single-step add.
        hostBlock.handleMinus_();
      }
    }

    var afterIdsLen = Array.isArray(hostBlock.argumentIds_) ? hostBlock.argumentIds_.length : beforeIdsLen;
    if (afterIdsLen > beforeIdsLen) {
      return branchSteps;
    }

    if (beforeMutation !== null && typeof hostBlock.mutationToDom === 'function') {
      var afterMutation = Blockly.Xml.domToText(hostBlock.mutationToDom());
      if (afterMutation !== beforeMutation) {
        return branchSteps;
      }
    }
  }

  return 0;
};

/**
 * Auto-extend as soon as the drag preview targets the last dynamic input.
 * @param {?Blockly.RenderedConnection} previewConnection The preview connection.
 * @private
 */
Blockly.BlockDragger.prototype.maybeAutoExtendTailFromPreviewConnection_ = function(previewConnection) {
  if (!this.shouldAllowAutoExtendNow_()) {
    return;
  }

  if (!previewConnection || !previewConnection.sourceBlock_) {
    return;
  }

  var hostBlock = previewConnection.sourceBlock_;
  if (!this.shouldAutoExtendHostBlock_(hostBlock)) {
    return;
  }

  if (!this.isLastDynamicInputConnection_(hostBlock, previewConnection)) {
    return;
  }

  var delta = this.autoExtendHostBlock_(hostBlock);
  if (delta > 0) {
    if (!Array.isArray(hostBlock.autoExtendDragDeltas_)) {
      hostBlock.autoExtendDragDeltas_ = [];
    }
    hostBlock.autoExtendDragDeltas_.push(delta);
    hostBlock.autoExtendDidInsert_ = true;
    hostBlock.autoExtendLastInsertMs_ = Date.now();
      this.ensureDynamicShadowsIfNeeded_(hostBlock);
  }
};

/**
 * Check whether the dragged block is near the host block's last dynamic input.
 * Uses a larger radius than snap preview so extension appears before precise hover.
 * @param {!Blockly.BlockSvg} hostBlock The extendable host block.
 * @return {boolean} True if dragged block is within general vicinity.
 * @private
 */
Blockly.BlockDragger.prototype.isNearLastDynamicInput_ = function(hostBlock) {
  if (!hostBlock || !this.draggingBlock_) {
    return false;
  }

  var draggedConnection = this.draggingBlock_.outputConnection || this.draggingBlock_.previousConnection;
  if (!draggedConnection) {
    return false;
  }

  var argumentIds = hostBlock.argumentIds_ || [];
  if (!argumentIds.length) {
    return false;
  }

  var input = hostBlock.getInput(argumentIds[argumentIds.length - 1]);
  if (!input || !input.connection) {
    return false;
  }

  if (!draggedConnection.checkType_(input.connection)) {
    return false;
  }

  // Dragged block anchor: edge that faces the host extension side.
  var draggedBounds = this.draggingBlock_.getBoundingRectangle && this.draggingBlock_.getBoundingRectangle();
  if (!draggedBounds || !draggedBounds.topLeft || !draggedBounds.bottomRight) {
    return false;
  }

  var isStatementTail = input.connection.type === Blockly.NEXT_STATEMENT;

  // Host reference: for statement tails, prefer exact input-connection
  // coordinates. For reporter/value tails, keep the previous edge-center
  // model to preserve existing extension behavior.
  var hostBounds = hostBlock.getBoundingRectangle && hostBlock.getBoundingRectangle();
  if (!hostBounds || !hostBounds.topLeft || !hostBounds.bottomRight) {
    return false;
  }

  var hostEdgeX;
  var hostEdgeY;
  if (isStatementTail &&
      typeof input.connection.x_ === 'number' && typeof input.connection.y_ === 'number') {
    hostEdgeX = input.connection.x_;
    hostEdgeY = input.connection.y_;
  } else {
    hostEdgeX = this.workspace_.RTL ? hostBounds.topLeft.x : hostBounds.bottomRight.x;
    hostEdgeY = (hostBounds.topLeft.y + hostBounds.bottomRight.y) / 2;
  }

  var draggedCenterX = (draggedBounds.topLeft.x + draggedBounds.bottomRight.x) / 2;
  var anchorX = hostEdgeX >= draggedCenterX ? draggedBounds.bottomRight.x : draggedBounds.topLeft.x;
  var anchorY = (draggedBounds.topLeft.y + draggedBounds.bottomRight.y) / 2;

  // Padded vicinity box around host extending edge.
  // Statement sockets need a larger target area so dragging near the lower
  // interior branch region still triggers extension.
  var halfW = Math.max(34, (Blockly.SNAP_RADIUS * 2.4));
  var halfH = Math.max(24, (Blockly.SNAP_RADIUS * 1.6));
  var upReach = halfH;
  var downReach = halfH;
  if (isStatementTail) {
    halfW = Math.max(58, (Blockly.SNAP_RADIUS * 3.5));
    // Bias reach downward so a block can stay lower and move horizontally
    // into the branch auto-extend zone without losing the preview.
    upReach = Math.max(36, (Blockly.SNAP_RADIUS * 1.35));
    downReach = Math.max(96, (Blockly.SNAP_RADIUS * 4.2));
  }
  var minX = hostEdgeX - halfW;
  var maxX = hostEdgeX + halfW;
  var minY = hostEdgeY - upReach;
  var maxY = hostEdgeY + downReach;

  var isNearTail = anchorX >= minX && anchorX <= maxX && anchorY >= minY && anchorY <= maxY;
  if (!isNearTail) {
    return false;
  }

  // Avoid treating the block-bottom stack notch as a tail-proximity hit.
  if (isStatementTail && hostBlock.nextConnection &&
      typeof hostBlock.nextConnection.x_ === 'number' &&
      typeof hostBlock.nextConnection.y_ === 'number') {
    var dxBottom = anchorX - hostBlock.nextConnection.x_;
    var dyBottom = anchorY - hostBlock.nextConnection.y_;
    // Keep only a tight exclusion around the notch itself.
    var bottomAvoidRadius = Math.max(18, Blockly.SNAP_RADIUS * 0.55);
    if ((dxBottom * dxBottom) + (dyBottom * dyBottom) <=
        (bottomAvoidRadius * bottomAvoidRadius)) {
      return false;
    }
  }

  return true;
};

/**
 * Auto-extend if the dragged block is generally near the host's last dynamic input.
 * @private
 */
Blockly.BlockDragger.prototype.maybeAutoExtendTailFromGeneralProximity_ = function(previewConnection) {
  this.maybeRetractTailWhenLeavingProximity_(previewConnection);

  if (!this.shouldAllowAutoExtendNow_()) {
    return;
  }

  var blocks = this.workspace_.getAllBlocks(false);
  for (var i = 0; i < blocks.length; i++) {
    var hostBlock = blocks[i];
    if (!this.shouldAutoExtendHostBlock_(hostBlock)) {
      continue;
    }
    if (!this.isNearLastDynamicInput_(hostBlock)) {
      continue;
    }

    this.registerAutoExtendCandidateForDrag_(hostBlock);

    var delta = this.autoExtendHostBlock_(hostBlock);
    if (delta > 0) {
      if (!Array.isArray(hostBlock.autoExtendDragDeltas_)) {
        hostBlock.autoExtendDragDeltas_ = [];
      }
      hostBlock.autoExtendDragDeltas_.push(delta);
      hostBlock.autoExtendDidInsert_ = true;
      hostBlock.autoExtendLastInsertMs_ = Date.now();
      this.ensureDynamicShadowsIfNeeded_(hostBlock);
    }
  }
};

/**
 * Retract one auto-added step from a host block.
 * @param {!Blockly.BlockSvg} block The host block.
 * @param {*} removeRecord Recorded insertion info for this step.
 * @return {boolean} True if a retraction step was applied.
 * @private
 */
Blockly.BlockDragger.prototype.retractOneAutoExtendStep_ = function(block, removeRecord) {
  if (this.isBranchAutoExtendCandidate_(block)) {
    var branchStepCount = (typeof removeRecord === 'number' && removeRecord > 0) ?
        removeRecord : 1;
    var didRetract = false;
    for (var i = 0; i < branchStepCount; i++) {
      if (typeof block.canRemove_ === 'function' && !block.canRemove_()) {
        break;
      }
      block.handleMinus_();
      didRetract = true;
    }
    return didRetract;
  }

  if (!block.extendDefinitions_) {
    return false;
  }

  var removeCount = typeof removeRecord === 'number' ? removeRecord : 0;
  if (removeCount <= 0) {
    return false;
  }

  var minInputs = Blockly.ExtenderMutation.getMinInputCount_(block);
  Blockly.ExtenderMutation.removeTailInputs_.call(block, removeCount, minInputs);
  return true;
};

/**
 * Retract an auto-added tail while dragging if the dragged block leaves vicinity
 * and the tail remains unused.
 * @param {?Blockly.RenderedConnection} previewConnection The current preview connection.
 * @private
 */
Blockly.BlockDragger.prototype.maybeRetractTailWhenLeavingProximity_ = function(previewConnection) {
  if (typeof Blockly.ExtenderMutation === 'undefined') {
    return;
  }

  var retractGraceMs = 550;

  for (var i = 0; i < this.autoExtendCandidates_.length; i++) {
    var block = this.autoExtendCandidates_[i];
    if (!this.isAutoExtendCandidate_(block) ||
        !block.autoExtendDidInsert_ ||
        !Array.isArray(block.autoExtendDragDeltas_) ||
        !block.autoExtendDragDeltas_.length) {
      continue;
    }

    var previewTargetsBlock = !!(previewConnection &&
        previewConnection.sourceBlock_ === block &&
        this.isLastDynamicInputConnection_(block, previewConnection));
    var stillNear = this.isNearLastDynamicInput_(block) || previewTargetsBlock;
    var insertedRecently = !!(this.shouldAllowAutoExtendNow_() &&
      block.autoExtendLastInsertMs_ &&
      (Date.now() - block.autoExtendLastInsertMs_) < retractGraceMs);
    if (stillNear || insertedRecently || this.getLastRealTailTarget_(block)) {
      continue;
    }

    var removeRecord = block.autoExtendDragDeltas_.pop();
    this.retractOneAutoExtendStep_(block, removeRecord);
    if (!block.autoExtendDragDeltas_.length) {
      block.autoExtendDidInsert_ = false;
    }
  }
};

/**
 * Retract any trailing auto-added tail slot that is still empty/shadow.
 * @private
 */
Blockly.BlockDragger.prototype.maybeRetractUnusedAutoTailAfterDrag_ = function() {
  if (typeof Blockly.ExtenderMutation === 'undefined') {
    return;
  }

  for (var i = 0; i < this.autoExtendCandidates_.length; i++) {
    var block = this.autoExtendCandidates_[i];
    if (!this.isAutoExtendCandidate_(block) ||
        !Array.isArray(block.autoExtendDragDeltas_) ||
        !block.autoExtendDragDeltas_.length) {
      continue;
    }

    while (block.autoExtendDragDeltas_.length) {
      // Keep auto-added inputs that are actually used.
      if (this.getLastRealTailTarget_(block)) {
        break;
      }

      var removeRecord = block.autoExtendDragDeltas_.pop();
      if (!this.retractOneAutoExtendStep_(block, removeRecord)) {
        break;
      }
    }
  }
};

/**
 * Snapshot blocks that were auto-extended this drag for post-drag reconciliation.
 * @return {!Array<!Blockly.BlockSvg>} Blocks that need tail shadow reconciliation.
 * @private
 */
Blockly.BlockDragger.prototype.getAutoExtendedBlocksForReconcile_ = function() {
  var blocks = [];
  for (var i = 0; i < this.autoExtendCandidates_.length; i++) {
    var block = this.autoExtendCandidates_[i];
    if (block && block.autoExtendDidInsert_) {
      blocks.push(block);
    }
  }
  return blocks;
};

/**
 * Delay shadow reconciliation until drag state has fully settled.
 * @param {!Array<!Blockly.BlockSvg>} candidateBlocks Candidate host blocks snapshot.
 * @private
 */
Blockly.BlockDragger.prototype.scheduleAutoExtendedTailShadowReconcile_ = function(candidateBlocks) {
  var self = this;
  var attemptReconcile = function(triesLeft) {
    if (self.workspace_ && self.workspace_.isDragging && self.workspace_.isDragging() && triesLeft > 0) {
      goog.Timer.callOnce(function() {
        attemptReconcile(triesLeft - 1);
      }, 25);
      return;
    }

    for (var i = 0; i < candidateBlocks.length; i++) {
      var block = candidateBlocks[i];
      if (!block) {
        continue;
      }
      if (typeof block.updateDisplay_ === 'function') {
        block.updateDisplay_();
      } else if (typeof block.rebuildShape_ === 'function') {
        block.rebuildShape_();
      }
      self.ensureDynamicShadowsIfNeeded_(block);
    }
  };

  goog.Timer.callOnce(function() {
    attemptReconcile(6);
  }, 0);
};

/**
 * If the last dynamic input should have a shadow but doesn't, create it.
 * @param {!Blockly.BlockSvg} block The extendable host block.
 * @private
 */
Blockly.BlockDragger.prototype.ensureTailShadowIfNeeded_ = function(block) {
  if (!this.isAutoExtendCandidate_(block) || !block.argumentIds_.length) {
    return;
  }

  var lastIndex = block.argumentIds_.length - 1;
  var input = block.getInput(block.argumentIds_[lastIndex]);
  if (!input || !input.connection || input.connection.targetBlock()) {
    return;
  }

  var definition = Blockly.ExtenderMutation.getInputDefinitionFromIndex_(lastIndex, block);
  if (!definition || !definition.shadow) {
    return;
  }

  var prevRecordUndo = Blockly.Events.recordUndo;
  Blockly.Events.recordUndo = false;
  try {
    var shadowBlock = block.workspace.newBlock(definition.shadow);
    if (definition.field) {
      var defaultValue = definition.defaultValue;
      if (defaultValue === null || typeof defaultValue === 'undefined') {
        defaultValue = Blockly.ExtenderMutation.getShadowFieldDefault_(definition.shadow, definition.field);
      }
      shadowBlock.setFieldValue(defaultValue, definition.field);
    }
    shadowBlock.setShadow(true);
    shadowBlock.initSvg();
    if (shadowBlock.outputConnection) {
      shadowBlock.outputConnection.connect(input.connection);
    }
    if (!input.connection.targetConnection) {
      shadowBlock.dispose();
    } else {
      shadowBlock.render(false);
      input.connection.setShadowDom(Blockly.Xml.blockToDom(shadowBlock));
      if (block.rendered && typeof block.render === 'function') {
        block.render(false);
      }
    }
  } finally {
    Blockly.Events.recordUndo = prevRecordUndo;
  }
};

/**
 * Attach a shadow block to an input using a definition object.
 * @param {!Blockly.BlockSvg} block Host block.
 * @param {!Blockly.Input} input Input that should receive the shadow.
 * @param {!Object} definition Input definition containing shadow metadata.
 * @private
 */
Blockly.BlockDragger.prototype.attachShadowForDefinition_ = function(block, input, definition) {
  if (!block || !input || !input.connection || !definition || !definition.shadow) {
    return;
  }
  if (input.connection.targetBlock()) {
    return;
  }

  var prevRecordUndo = Blockly.Events.recordUndo;
  Blockly.Events.recordUndo = false;
  try {
    var shadowBlock = block.workspace.newBlock(definition.shadow);
    if (definition.field) {
      var defaultValue = definition.defaultValue;
      if (defaultValue === null || typeof defaultValue === 'undefined') {
        defaultValue = Blockly.ExtenderMutation.getShadowFieldDefault_(definition.shadow, definition.field);
      }
      shadowBlock.setFieldValue(defaultValue, definition.field);
    }
    shadowBlock.setShadow(true);
    shadowBlock.initSvg();
    if (shadowBlock.outputConnection) {
      shadowBlock.outputConnection.connect(input.connection);
    }
    if (!input.connection.targetConnection) {
      shadowBlock.dispose();
    } else {
      shadowBlock.render(false);
      input.connection.setShadowDom(Blockly.Xml.blockToDom(shadowBlock));
      if (block.rendered && typeof block.render === 'function') {
        block.render(false);
      }
    }
  } finally {
    Blockly.Events.recordUndo = prevRecordUndo;
  }
};

/**
 * Ensure dynamic inputs that define shadows have a live shadow during drag.
 * For classic extenders this means the current tail; for branch mutators it
 * backfills any unresolved value shadow defined by active definitions.
 * @param {!Blockly.BlockSvg} block The extendable host block.
 * @private
 */
Blockly.BlockDragger.prototype.ensureDynamicShadowsIfNeeded_ = function(block) {
  if (!this.isAutoExtendCandidate_(block) || !block.argumentIds_.length) {
    return;
  }

  if (block.extendDefinitions_) {
    this.ensureTailShadowIfNeeded_(block);
    return;
  }

  if (!this.isBranchAutoExtendCandidate_(block) ||
      typeof block.getActiveDefinitions_ !== 'function') {
    return;
  }

  var definitions = block.getActiveDefinitions_();
  if (!Array.isArray(definitions) || !definitions.length) {
    return;
  }

  var definitionById = Object.create(null);
  for (var i = 0; i < definitions.length; i++) {
    var definition = definitions[i];
    if (definition && definition.id && definition.shadow) {
      definitionById[definition.id] = definition;
    }
  }

  for (var j = 0; j < block.argumentIds_.length; j++) {
    var inputId = block.argumentIds_[j];
    var shadowDefinition = definitionById[inputId];
    if (!shadowDefinition) {
      continue;
    }
    var input = block.getInput(inputId);
    if (!input || !input.connection || input.connection.targetBlock()) {
      continue;
    }
    this.attachShadowForDefinition_(block, input, shadowDefinition);
  }
};

/**
 * Clear temporary per-drag auto-extend bookkeeping state.
 * @private
 */
Blockly.BlockDragger.prototype.clearAutoExtendDragState_ = function() {
  for (var i = 0; i < this.autoExtendCandidates_.length; i++) {
    this.autoExtendCandidates_[i].autoExtendDragDeltas_ = null;
    this.autoExtendCandidates_[i].autoExtendDidInsert_ = null;
    this.autoExtendCandidates_[i].autoExtendLastInsertMs_ = null;
  }
  this.autoExtendCandidates_ = [];
};

/**
 * Register a block as a drag-scoped candidate for auto tail extension.
 * @param {?Blockly.BlockSvg} block The block to track.
 * @private
 */
Blockly.BlockDragger.prototype.registerAutoExtendCandidateForDrag_ = function(block) {
  if (!block || !this.isAutoExtendCandidate_(block)) {
    return;
  }
  if (this.autoExtendCandidates_.indexOf(block) !== -1) {
    return;
  }
  block.autoExtendDragDeltas_ = [];
  block.autoExtendDidInsert_ = false;
  block.autoExtendLastInsertMs_ = null;
  this.autoExtendCandidates_.push(block);
};

/**
 * Fire an event when the dragged blocks move outside or back into the blocks workspace
 * @param {?boolean} isOutside True if the drag is going outside the visible area.
 * @private
 */
Blockly.BlockDragger.prototype.fireDragOutsideEvent_ = function(isOutside) {
  var event = new Blockly.Events.DragBlockOutside(this.draggingBlock_);
  event.isOutside = isOutside;
  Blockly.Events.fire(event);
};

/**
 * Fire an end drag event at the end of a block drag.
 * @param {?boolean} isOutside True if the drag is going outside the visible area.
 * @private
 */
Blockly.BlockDragger.prototype.fireEndDragEvent_ = function(isOutside) {
  var event = new Blockly.Events.EndBlockDrag(this.draggingBlock_, isOutside);
  Blockly.Events.fire(event);
};

/**
 * Fire a move event at the end of a block drag.
 * @private
 */
Blockly.BlockDragger.prototype.fireMoveEvent_ = function() {
  var event = new Blockly.Events.BlockMove(this.draggingBlock_);
  var ws = this.workspace_;
  event.oldCoordinate = ws.RTL ?
      new goog.math.Coordinate(ws.getWidth() - this.startXY_.x, this.startXY_.y) :
      this.startXY_;
  event.recordNew();
  Blockly.Events.fire(event);
};

/**
 * Shut the trash can and, if necessary, delete the dragging block.
 * Should be called at the end of a block drag.
 * @return {boolean} whether the block was deleted.
 * @private
 */
Blockly.BlockDragger.prototype.maybeDeleteBlock_ = function() {
  var trashcan = this.workspace_.trashcan;

  if (this.wouldDeleteBlock_) {
    if (trashcan) {
      goog.Timer.callOnce(trashcan.close, 100, trashcan);
    }
    // Fire a move event, so we know where to go back to for an undo.
    this.fireMoveEvent_();
    this.draggingBlock_.dispose(false, true);
  } else if (trashcan) {
    // Make sure the trash can is closed.
    trashcan.close();
  }
  return this.wouldDeleteBlock_;
};

/**
 * Update the cursor (and possibly the trash can lid) to reflect whether the
 * dragging block would be deleted if released immediately.
 * @param {boolean} isOutside True if the cursor is outside of the blocks workspace
 * @private
 */
Blockly.BlockDragger.prototype.updateCursorDuringBlockDrag_ = function(isOutside) {
  this.wouldDeleteBlock_ = this.draggedConnectionManager_.wouldDeleteBlock();
  var trashcan = this.workspace_.trashcan;
  if (this.wouldDeleteBlock_) {
    this.draggingBlock_.setDeleteStyle(true);
    if (this.deleteArea_ == Blockly.DELETE_AREA_TRASH && trashcan) {
      trashcan.setOpen_(true);
    }
  } else {
    this.draggingBlock_.setDeleteStyle(false);
    if (trashcan) {
      trashcan.setOpen_(false);
    }
  }

  if (isOutside) {
    // Let mouse events through to GUI
    this.draggingBlock_.setMouseThroughStyle(true);
  } else {
    this.draggingBlock_.setMouseThroughStyle(false);
  }
};

/**
 * Convert a coordinate object from pixels to workspace units, including a
 * correction for mutator workspaces.
 * This function does not consider differing origins.  It simply scales the
 * input's x and y values.
 * @param {!goog.math.Coordinate} pixelCoord A coordinate with x and y values
 *     in css pixel units.
 * @return {!goog.math.Coordinate} The input coordinate divided by the workspace
 *     scale.
 * @private
 */
Blockly.BlockDragger.prototype.pixelsToWorkspaceUnits_ = function(pixelCoord) {
  var result = new goog.math.Coordinate(pixelCoord.x / this.workspace_.scale,
      pixelCoord.y / this.workspace_.scale);
  if (this.workspace_.isMutator) {
    // If we're in a mutator, its scale is always 1, purely because of some
    // oddities in our rendering optimizations.  The actual scale is the same as
    // the scale on the parent workspace.
    // Fix that for dragging.
    var mainScale = this.workspace_.options.parentWorkspace.scale;
    result = result.scale(1 / mainScale);
  }
  return result;
};

/**
 * Move all of the icons connected to this drag.
 * @param {!goog.math.Coordinate} dxy How far to move the icons from their
 *     original positions, in workspace units.
 * @private
 */
Blockly.BlockDragger.prototype.dragIcons_ = function(dxy) {
  // Moving icons moves their associated bubbles.
  for (var i = 0; i < this.dragIconData_.length; i++) {
    var data = this.dragIconData_[i];
    data.icon.setIconLocation(goog.math.Coordinate.sum(data.location, dxy));
  }
};
