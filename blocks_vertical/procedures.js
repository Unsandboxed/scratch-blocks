/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2012 Google Inc.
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
 * @fileoverview Procedure blocks for Scratch.
 */

import goog from '../closure-library/closure/goog/base.js';
import Blockly from '../core/blockly_namespace.js';
import '../core/blocks.js';
import '../core/colours.js';
import '../core/constants.js';
import './vertical_extensions.js';

Blockly.ScratchBlocks = Blockly.ScratchBlocks || {};
Blockly.ScratchBlocks.ProcedureUtils = Blockly.ScratchBlocks.ProcedureUtils || {};

// Serialization and deserialization.

Blockly.ScratchBlocks.ProcedureUtils.parseReturnMutation = function(xmlElement) {
  if (xmlElement.hasAttribute('return')) {
    var type = +xmlElement.getAttribute('return');
    if (
      type === Blockly.PROCEDURES_CALL_TYPE_STATEMENT ||
      type === Blockly.PROCEDURES_CALL_TYPE_REPORTER ||
      type === Blockly.PROCEDURES_CALL_TYPE_BOOLEAN ||
      type === Blockly.PROCEDURES_CALL_TYPE_HAT ||
      type === Blockly.PROCEDURES_CALL_TYPE_ARRAY ||
      type === Blockly.PROCEDURES_CALL_TYPE_OBJECT
    ) {
      return type;
    }
  }
  return Blockly.PROCEDURES_CALL_TYPE_STATEMENT;
};

Blockly.ScratchBlocks.ProcedureUtils.parseColourMutation = function(colour) {
  if (colour.startsWith("colours_")) {
    var id = colour.replace("colours_", "");
    var callback = Blockly.ScratchBlocks.VerticalExtensions.colourHelper(id);
    callback.call(this);
    return;
  }
  if (colour.startsWith("#")) {
    this.setColour(colour);
    return;
  }
  var callback = Blockly.ScratchBlocks.VerticalExtensions.colourHelper("more");
  callback.call(this);
};

/**
 * Create XML to represent the (non-editable) name and arguments of a procedure
 * call block.
 * @return {!Element} XML storage element.
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.callerMutationToDom = function() {
  var container = document.createElement('mutation');
  container.setAttribute('proccode', this.procCode_);
  container.setAttribute('argumentids', JSON.stringify(this.argumentIds_));
  container.setAttribute('argumentshapes', JSON.stringify(this.argumentShapes_ || []));
  container.setAttribute('warp', JSON.stringify(this.warp_));
  container.setAttribute('colour', this.customColour_);
  container.setAttribute('hat', this.return_ === Blockly.PROCEDURES_CALL_TYPE_HAT);
  container.setAttribute('hatAlwaysActivated', this.hatAlwaysActivated_);
  container.setAttribute('global', this.global_);
  container.setAttribute('return', this.return_);
  container.setAttribute('pollutelocals', this.pollutelocals_ || false);
  return container;
};

/**
 * Parse XML to restore the (non-editable) name and arguments of a procedure
 * call block.
 * @param {!Element} xmlElement XML storage element.
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.callerDomToMutation = function(xmlElement) {
  this.procCode_ = xmlElement.getAttribute('proccode');
  this.generateShadows_ =
      JSON.parse(xmlElement.getAttribute('generateshadows'));
  this.argumentIds_ = JSON.parse(xmlElement.getAttribute('argumentids'));
  this.argumentShapes_ = JSON.parse(xmlElement.getAttribute('argumentshapes') || '[]');
  this.warp_ = JSON.parse(xmlElement.getAttribute('warp'));
  this.global_ = JSON.parse(xmlElement.getAttribute('global'));
  if (xmlElement.getAttribute('colour')) {
    this.customColour_ = xmlElement.getAttribute('colour');
  }
  this.return_ = Blockly.ScratchBlocks.ProcedureUtils.parseReturnMutation(xmlElement);
  this.hat_ = this.return_ === Blockly.PROCEDURES_CALL_TYPE_HAT;
  this.hatAlwaysActivated_ = !!JSON.parse(xmlElement.getAttribute('hatAlwaysActivated') || 'true');
  this.pollutelocals_ = !!JSON.parse(xmlElement.getAttribute('pollutelocals') || 'false');
  this.workspace.enableProcedureReturns();

  // TODO: we force a return update to ensure branch blocks go back to a generic shape.
  // Implement some checks so that we're not unnecessarily re-checking returns.
  this.updateDisplay_(true);
};

/**
 * Create XML to represent the (non-editable) name and arguments of a
 * procedures_prototype block or a procedures_declaration block.
 * @param {boolean=} opt_generateShadows Whether to include the generateshadows
 *     flag in the generated XML.  False if not provided.
 * @return {!Element} XML storage element.
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.definitionMutationToDom = function(
    opt_generateShadows) {
  var container = document.createElement('mutation');

  if (opt_generateShadows) {
    container.setAttribute('generateshadows', true);
  }
  container.setAttribute('proccode', this.procCode_);
  container.setAttribute('argumentids', JSON.stringify(this.argumentIds_));
  container.setAttribute('argumentshapes', JSON.stringify(this.argumentShapes_ || []));
  container.setAttribute('argumentnames', JSON.stringify(this.displayNames_));
  container.setAttribute('argumentdefaults',
      JSON.stringify(this.argumentDefaults_));
  container.setAttribute('warp', JSON.stringify(this.warp_));
  container.setAttribute('colour', this.customColour_);
  container.setAttribute('hat', this.return_ === Blockly.PROCEDURES_CALL_TYPE_HAT);
  container.setAttribute('hatAlwaysActivated', this.hatAlwaysActivated_);
  container.setAttribute('global', this.global_);
  container.setAttribute('return', this.return_);
  container.setAttribute('pollutelocals', this.pollutelocals_);
  return container;
};

/**
 * Parse XML to restore the (non-editable) name and arguments of a
 * procedures_prototype block or a procedures_declaration block.
 * @param {!Element} xmlElement XML storage element.
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.definitionDomToMutation = function(xmlElement) {
  this.procCode_ = xmlElement.getAttribute('proccode');
  this.warp_ = JSON.parse(xmlElement.getAttribute('warp'));
  this.global_ = JSON.parse(xmlElement.getAttribute('global'));
  this.return_ = Blockly.ScratchBlocks.ProcedureUtils.parseReturnMutation(xmlElement);
  this.hat_ = this.return_ === Blockly.PROCEDURES_CALL_TYPE_HAT;
  this.hatAlwaysActivated_ = !!JSON.parse(xmlElement.getAttribute('hatAlwaysActivated') || 'true');
  this.pollutelocals_ = !!JSON.parse(xmlElement.getAttribute('pollutelocals') || 'false');
  if (xmlElement.getAttribute('colour')) {
    this.customColour_ = xmlElement.getAttribute('colour');
  }

  var prevArgIds = this.argumentIds_;
  var prevDisplayNames = this.displayNames_;

  this.argumentIds_ = JSON.parse(xmlElement.getAttribute('argumentids'));
  this.argumentShapes_ = JSON.parse(xmlElement.getAttribute('argumentshapes') || '[]');
  this.displayNames_ = JSON.parse(xmlElement.getAttribute('argumentnames'));
  this.argumentDefaults_ = JSON.parse(
      xmlElement.getAttribute('argumentdefaults'));
  this.updateDisplay_();
  if (this.updateArgumentReporterNames_) {
    this.updateArgumentReporterNames_(prevArgIds, prevDisplayNames);
  }
};

Blockly.ScratchBlocks.ProcedureUtils.argumentReporterMutationToDom = function() {
  if (!this.rendered || this.isShadow()) return document.createElement('mutation');
  return Blockly.ColourMutation.mutationToDom.call(this, Blockly.Colours.more);
};
Blockly.ScratchBlocks.ProcedureUtils.argumentReporterDomToMutation = function(node) {
  // NOTE: Insertion markers shouldnt get their colour applied because statement arguments exist.
  if (this.isShadow() || this.isInsertionMarker()) return null;
  return Blockly.ColourMutation.domToMutation.call(this, node);
};

// End of serialization and deserialization.

// Shared by all three procedure blocks (procedures_declaration,
// procedures_call, and procedures_prototype).
// TODO: Update any calls to the old way of getting a procCode to use this instead
/**
 * Returns the name of the procedure this block calls, or the empty string if
 * it has not yet been set.
 * @return {string} Procedure name.
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.getProcCode = function() {
  var procCode_ = Blockly.Procedures.getProcCodeOf(this)[1];

  return procCode_;
};

/**
 * Update the block's structure and appearance to match the internally stored
 * mutation.
 * @param {boolean} forceReturnUpdate Force an update if the block has a return type.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.updateDisplay_ = function(forceReturnUpdate) {
  var wasRendered = this.rendered;
  this.rendered = false;

  var connectionMap = this.disconnectOldBlocks_();
  this.removeAllInputs_();

  this.createAllInputs_(connectionMap);
  this.deleteShadows_(connectionMap);

  // Insertion markers should keep their white colour.
  if (!this.isInsertionMarker()) {
    Blockly.ScratchBlocks.ProcedureUtils.parseColourMutation.call(this, this.customColour_);
  }

  var returnType = this.return_;

  // TODO: There is a lot of repeat checks in here.
  // This should ideally be tidied up.
  if ((!wasRendered || forceReturnUpdate) && this.getReturn) {
    this.setInputsInline(true);

    returnType = this.getReturn();

    if (this.hasStatementInput && returnType === Blockly.PROCEDURES_CALL_TYPE_HAT) {
      this.setPreviousStatement(false, null);
      this.setNextStatement(true, null);
    }
    if (returnType === Blockly.PROCEDURES_CALL_TYPE_STATEMENT) {
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
    } else if (returnType === Blockly.PROCEDURES_CALL_TYPE_BOOLEAN) {
      this.setOutput(true, null);
      this.setOutputShape(Blockly.OUTPUT_SHAPE_HEXAGONAL);
    } else if (returnType === Blockly.PROCEDURES_CALL_TYPE_ARRAY) {
      this.setOutput(true, null);
      this.setOutputShape(Blockly.OUTPUT_SHAPE_SQUARE);
    } else if (returnType === Blockly.PROCEDURES_CALL_TYPE_OBJECT) {
      this.setOutput(true, null);
      this.setOutputShape(Blockly.OUTPUT_SHAPE_OBJECT);
    } else {
      if (returnType === Blockly.PROCEDURES_CALL_TYPE_HAT) {
        this.setPreviousStatement(false, null);
        this.setNextStatement(true, null);
      } else {
        this.setOutput(true, Blockly.Procedures.ENFORCE_TYPES ? 'Number' : null);
        this.setOutputShape(Blockly.OUTPUT_SHAPE_ROUND);
      }
    }
  } else if (this.type === 'procedures_declaration') {
    if (this.hat_) {
      this.setPreviousStatement(false, null);
      this.setNextStatement(true, null);
    } else {
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
    }
  }

  var wasCap_ = this.startHat_ || this.susCapBoi_;

  this.susCapBoi_ = (
    returnType === Blockly.PROCEDURES_CALL_TYPE_HAT &&
    this.type === Blockly.PROCEDURES_PROTOTYPE_BLOCK_TYPE
  );
  this.cursorYoffset_ = this.susCapBoi_ ? Blockly.BlockSvg.START_HAT_HEIGHT / 2 : 0;

  this.rendered = wasRendered;
  if (wasRendered && !this.isInsertionMarker()) {
    this.initSvg();
    this.render();

    if (this.susCapBoi_ !== wasCap_ && this.type === Blockly.PROCEDURES_PROTOTYPE_BLOCK_TYPE && this.parentBlock_) {
      this.parentBlock_.render();
    }
  }
};

/**
 * Disconnect old blocks from all value inputs on this block, but hold onto them
 * in case they can be reattached later.  Also save the shadow DOM if it exists.
 * The result is a map from argument ID to information that was associated with
 * that argument at the beginning of the mutation.
 * @return {!Object.<string, {shadow: Element, block: Blockly.Block}>} An object
 *     mapping argument IDs to blocks and shadow DOMs.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.disconnectOldBlocks_ = function() {
  // Remove old stuff
  var connectionMap = {};
  for (var i = 0, input; input = this.inputList[i]; i++) {
    if (input.connection) {
      var target = input.connection.targetBlock();
      var saveInfo = {
        shadow: input.connection.getShadowDom(),
        block: target
      };
      connectionMap[input.name] = saveInfo;

      // Remove the shadow DOM, then disconnect the block.  Otherwise a shadow
      // block will respawn instantly, and we'd have to remove it when we remove
      // the input.
      input.connection.setShadowDom(null);
      if (target) {
        input.connection.disconnect();
      }
    }
  }
  return connectionMap;
};

/**
 * Remove all inputs on the block, including dummy inputs.
 * Assumes no input has shadow DOM set.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.removeAllInputs_ = function() {
  // Delete inputs directly instead of with block.removeInput to avoid splicing
  // out of the input list at every index.
  for (var i = 0, input; input = this.inputList[i]; i++) {
    input.dispose();
  }
  this.inputList = [];
};

/**
 * Create all inputs specified by the new procCode, and populate them with
 * shadow blocks or reconnected old blocks as appropriate.
 * @param {!Object.<string, {shadow: Element, block: Blockly.Block}>}
 *     connectionMap An object mapping argument IDs to blocks and shadow DOMs.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.createAllInputs_ = function(connectionMap) {
  // Split the proc into components, by %n, %b, %f, and %s, %o, %a (ignoring escaped).
  var procComponents = this.procCode_.split(/(?=[^\\]%[nbsfoa])/);
  procComponents = procComponents.map(function(c) {
    return c.trim(); // Strip whitespace.
  });
  // Create arguments and labels as appropriate.
  var argumentCount = 0;
  var hasAnyField = false;
  for (var i = 0, component; component = procComponents[i]; i++) {
    var labelText;
    if (component.substring(0, 1) == '%') {
      var argumentType = component.substring(1, 2);
      if ('nbspfoa'.indexOf(argumentType) === -1) {
        throw new Error("Found an custom procedure with an invalid type: " + argumentType);
      }
      labelText = component.substring(2).trim();

      var id = this.argumentIds_[argumentCount];
      var argumentShape = (this.argumentShapes_ && this.argumentShapes_[argumentCount]) || null;

      if (argumentType != 'f') {
        var input = this.appendValueInput(id);
        switch(argumentType) {
          case 'b':
            input.setCheck('Boolean');
            break;
          case 'a':
            input.setCheck('Array');
            if (argumentShape === 'vector' && input.connection) {
              input.connection.outputShape_ = Blockly.OUTPUT_SHAPE_VECTOR;
            }
            break;
          case 'o':
            input.setCheck('Object');
            break;
        }
      } else {
        var input = this.appendStatementInput(id);
      }
      this.populateArgument_(argumentType, argumentCount, connectionMap, id,
          input);
      hasAnyField = true;
      argumentCount++;
    } else {
      labelText = component.trim();
    }
    labelText = labelText.replace(/\\%/, '%');
    // don't add empty labels which will just waste space
    if (labelText) {
      this.addProcedureLabel_(labelText);
      hasAnyField = true;
    }
  }
  // Custom reporters will crash editor if they have no fields.
  if (!hasAnyField) {
    this.addProcedureLabel_(' ');
  }
};

/**
 * Delete all shadow blocks in the given map.
 * @param {!Object.<string, Blockly.Block>} connectionMap An object mapping
 *     argument IDs to the blocks that were connected to those IDs at the
 *     beginning of the mutation.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.deleteShadows_ = function(connectionMap) {
  // Get rid of all of the old shadow blocks if they aren't connected.
  if (connectionMap) {
    for (var id in connectionMap) {
      var saveInfo = connectionMap[id];
      if (saveInfo) {
        var block = saveInfo['block'];
        if (block && block.isShadow()) {
          block.dispose();
          connectionMap[id] = null;
          // At this point we know which shadow DOMs are about to be orphaned in
          // the VM.  What do we do with that information?
        }
      }
    }
  }
};
// End of shared code.

/**
 * Add a label field with the given text to a procedures_call or
 * procedures_prototype block.
 * @param {string} text The label text.
 * @private
 */
Blockly.ScratchBlocks.ProcedureUtils.addLabelField_ = function(text) {
  this.appendDummyInput().appendField(text);
};

/**
 * Add a label editor with the given text to a procedures_declaration
 * block.  Editing the text in the label editor updates the text of the
 * corresponding label fields on function calls.
 * @param {string} text The label text.
 * @private
 */
Blockly.ScratchBlocks.ProcedureUtils.addLabelEditor_ = function(text) {
  if (text) {
    this.appendDummyInput(Blockly.utils.genUid()).
        appendField(new Blockly.FieldTextInputRemovable(text));
  }
};

/**
 * Build a DOM node representing a shadow block of the given type.
 * @param {string} type One of 's' (string) or 'n' (number).
 * @return {!Element} The DOM node representing the new shadow block.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.buildShadowDom_ = function(type) {
  var shadowDom = goog.dom.createDom('shadow');
  if (type == 'n') {
    var shadowType = 'math_number';
    var fieldName = 'NUM';
    var fieldValue = '1';
  } else {
    var shadowType = 'text';
    var fieldName = 'TEXT';
    var fieldValue = '';
  }
  shadowDom.setAttribute('type', shadowType);
  var fieldDom = goog.dom.createDom('field', null, fieldValue);
  fieldDom.setAttribute('name', fieldName);
  shadowDom.appendChild(fieldDom);
  return shadowDom;
};

/**
 * Create a new shadow block and attach it to the given input.
 * @param {!Blockly.Input} input The value input to attach a block to.
 * @param {string} argumentType One of 'b' (boolean), 's' (string) or
 *     'n' (number).
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.attachShadow_ = function(input,
    argumentType) {
  if (argumentType == 'n' || argumentType == 's') {
    var blockType = argumentType == 'n' ? 'math_number' : 'text';
    Blockly.Events.disable();
    try {
      var newBlock = this.workspace.newBlock(blockType);
      if (argumentType == 'n') {
        newBlock.setFieldValue('1', 'NUM');
      } else {
        newBlock.setFieldValue('', 'TEXT');
      }
      newBlock.setShadow(true);
      if (!this.isInsertionMarker()) {
        newBlock.initSvg();
        newBlock.render(false);
      }
    } finally {
      Blockly.Events.enable();
    }
    if (Blockly.Events.isEnabled()) {
      Blockly.Events.fire(new Blockly.Events.BlockCreate(newBlock));
    }
    newBlock.outputConnection.connect(input.connection);
  }
};

/**
 * Create a new argument reporter block.
 * @param {string} argumentType One of 'b' (boolean), 's' (string) or
 *     'n' (number).
 * @param {string} displayName The name of the argument as provided by the
 *     user, which becomes the text of the label on the argument reporter block.
 * @return {!Blockly.BlockSvg} The newly created argument reporter block.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.createArgumentReporter_ = function(
  argumentType, displayName, opt_argumentShape) {
  var blockType;
  switch(argumentType) {
    case 'n':
    case 's':
      blockType = 'argument_reporter_string_number';
      break;
    case 'b':
      blockType = 'argument_reporter_boolean';
      break;
    case 'f':
      blockType = 'argument_statement';
      break;
    case 'a':
      blockType = opt_argumentShape === 'vector' ?
          'argument_reporter_vector' : 'argument_reporter_array';
      break;
    case 'o':
      blockType = 'argument_reporter_object';
      break;
  }
  Blockly.Events.disable();
  try {
    var newBlock = this.workspace.newBlock(blockType);
    newBlock.setShadow(true);
    newBlock.setFieldValue(displayName, 'VALUE');
    if (!this.isInsertionMarker()) {
      newBlock.initSvg();
      newBlock.render(false);
    }
  } finally {
    Blockly.Events.enable();
  }
  if (Blockly.Events.isEnabled()) {
    Blockly.Events.fire(new Blockly.Events.BlockCreate(newBlock));
  }
  return newBlock;
};

/**
 * Populate the argument by attaching the correct child block or shadow to the
 * given input.
 * @param {string} type One of 'b' (boolean), 's' (string) or 'n' (number).
 * @param {number} index The index of this argument into the argument id array.
 * @param {!Object.<string, {shadow: Element, block: Blockly.Block}>}
 *     connectionMap An object mapping argument IDs to blocks and shadow DOMs.
 * @param {string} id The ID of the input to populate.
 * @param {!Blockly.Input} input The newly created input to populate.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.populateArgumentOnCaller_ = function(type,
    index, connectionMap, id, input) {
  var oldBlock = null;
  var oldShadow = null;
  if (connectionMap && (id in connectionMap)) {
    var saveInfo = connectionMap[id];
    oldBlock = saveInfo['block'];
    oldShadow = saveInfo['shadow'];
  }

  if (connectionMap && oldBlock) {
    // Reattach the old block and shadow DOM.
    connectionMap[input.name] = null;
    if (type == 'f') {
      oldBlock.previousConnection.connect(input.connection);
    } else {
      oldBlock.outputConnection.connect(input.connection);
    }
    if ((type == 'n' || type == 's') && this.generateShadows_) {
      var shadowDom = oldShadow || this.buildShadowDom_(type);
      input.connection.setShadowDom(shadowDom);
    }
  } else if (this.generateShadows_) {
    this.attachShadow_(input, type);
  }
};

/**
 * Populate the argument by attaching the correct argument reporter to the given
 * input.
 * @param {string} type One of 'b' (boolean), 's' (string) or 'n' (number).
 * @param {number} index The index of this argument into the argument ID and
 *     argument display name arrays.
 * @param {!Object.<string, {shadow: Element, block: Blockly.Block}>}
 *     connectionMap An object mapping argument IDs to blocks and shadow DOMs.
 * @param {string} id The ID of the input to populate.
 * @param {!Blockly.Input} input The newly created input to populate.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.populateArgumentOnPrototype_ = function(
    type, index, connectionMap, id, input) {
  var oldBlock = null;
  if (connectionMap && (id in connectionMap)) {
    var saveInfo = connectionMap[id];
    oldBlock = saveInfo['block'];
  }

  var argumentShape = (this.argumentShapes_ && this.argumentShapes_[index]) || null;
  var oldTypeMatches =
    Blockly.ScratchBlocks.ProcedureUtils.checkOldTypeMatches_(oldBlock, type, argumentShape);
  var displayName = this.displayNames_[index];

  // Decide which block to attach.
  if (connectionMap && oldBlock && oldTypeMatches) {
    // Update the text if needed. The old argument reporter is the same type,
    // and on the same input, but the argument's display name may have changed.
    var argumentReporter = oldBlock;
    argumentReporter.setFieldValue(displayName, 'VALUE');
    connectionMap[input.name] = null;
  } else {
    var argumentReporter = this.createArgumentReporter_(type, displayName, argumentShape);
  }

  // Attach the block.
  if (type == 'f') {
    input.connection.connect(argumentReporter.previousConnection);
  } else {
    input.connection.connect(argumentReporter.outputConnection);
  }
};

/**
 * Populate the argument by attaching the correct argument editor to the given
 * input.
 * @param {string} type One of 'b' (boolean), 's' (string) or 'n' (number).
 * @param {number} index The index of this argument into the argument id and
 *     argument display name arrays.
 * @param {!Object.<string, {shadow: Element, block: Blockly.Block}>}
 *     connectionMap An object mapping argument IDs to blocks and shadow DOMs.
 * @param {string} id The ID of the input to populate.
 * @param {!Blockly.Input} input The newly created input to populate.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.populateArgumentOnDeclaration_ = function(
    type, index, connectionMap, id, input) {
  var argumentShape = (this.argumentShapes_ && this.argumentShapes_[index]) || null;

  var oldBlock = null;
  if (connectionMap && (id in connectionMap)) {
    var saveInfo = connectionMap[id];
    oldBlock = saveInfo['block'];
  }

  // TODO: This always returns false, because it checks for argument reporter
  // blocks instead of argument editor blocks.  Create a new version for argument
  // editors.
  var oldTypeMatches =
    Blockly.ScratchBlocks.ProcedureUtils.checkOldTypeMatches_(oldBlock, type, argumentShape);
  var displayName = this.displayNames_[index];

  // Decide which block to attach.
  if (oldBlock && oldTypeMatches) {
    var argumentEditor = oldBlock;
    oldBlock.setFieldValue(displayName, 'TEXT');
    connectionMap[input.name] = null;
  } else {
    var argumentEditor = this.createArgumentEditor_(type, displayName, argumentShape);
  }

  // Attach the block.
  if (type == 'f') {
    input.connection.connect(argumentEditor.previousConnection);
  } else {
    input.connection.connect(argumentEditor.outputConnection);
  }
};

/**
 * Check whether the type of the old block corresponds to the given argument
 * type.
 * @param {Blockly.BlockSvg} oldBlock The old block to check.
 * @param {string} type The argument type.  One of 'n', 'n', or 's'.
 * @return {boolean} True if the type matches, false otherwise.
 */
Blockly.ScratchBlocks.ProcedureUtils.checkOldTypeMatches_ = function(oldBlock,
  type, opt_argumentShape) {
  if (!oldBlock) {
    return false;
  }
  if ((type == 'n' || type == 's') &&
      oldBlock.type == 'argument_reporter_string_number') {
    return true;
  }
  if (type == 'b' && oldBlock.type == 'argument_reporter_boolean') {
    return true;
  }
  if (type == 'f' && oldBlock.type == 'argument_statement') {
    return true;
  }
  if (type == 'a' && oldBlock.type == 'argument_reporter_array') {
    return opt_argumentShape !== 'vector';
  }
  if (type == 'a' && oldBlock.type == 'argument_reporter_vector') {
    return opt_argumentShape === 'vector';
  }
  if (type == 'o' && oldBlock.type == 'argument_reporter_object') {
    return true;
  }
  return false;
};

/**
 * Create an argument editor.
 * An argument editor is a shadow block with a single text field, which is used
 * to set the display name of the argument.
 * @param {string} argumentType One of 'b' (boolean), 's' (string) or
 *     'n' (number).
 * @param {string} displayName The display name  of this argument, which is the
 *     text of the field on the shadow block.
 * @return {!Blockly.BlockSvg} The newly created argument editor block.
 * @private
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.createArgumentEditor_ = function(
  argumentType, displayName, opt_argumentShape) {
  Blockly.Events.disable();
  try {
    var blockType;
    switch(argumentType) {
      case 'n':
        blockType = 'argument_editor_number';
        break;
      case 's':
        blockType = 'argument_editor_string_number';
        break;
      case 'b':
        blockType = 'argument_editor_boolean';
        break;
      case 'f':
        blockType = 'argument_editor_statement';
        break;
      case 'a':
        blockType = opt_argumentShape === 'vector' ?
            'argument_editor_vector' : 'argument_editor_array';
        break;
      case 'o':
        blockType = 'argument_editor_object';
        break;
    }
    var newBlock = this.workspace.newBlock(blockType);
    newBlock.setFieldValue(displayName, 'TEXT');
    newBlock.setShadow(true);
    if (!this.isInsertionMarker()) {
      newBlock.initSvg();
      newBlock.render(false);
    }
  } finally {
    Blockly.Events.enable();
  }
  if (Blockly.Events.isEnabled()) {
    Blockly.Events.fire(new Blockly.Events.BlockCreate(newBlock));
  }
  return newBlock;
};

/**
 * Update the serializable information on the block based on the existing inputs
 * and their text.
 */
Blockly.ScratchBlocks.ProcedureUtils.updateDeclarationProcCode_ = function() {
  this.procCode_ = '';
  this.displayNames_ = [];
  this.argumentIds_ = [];
  this.argumentDefaults_ = [];
  this.argumentShapes_ = [];
  for (var i = 0; i < this.inputList.length; i++) {
    if (i != 0) {
      this.procCode_ += ' ';
    }
    var input = this.inputList[i];
    if (input.type == Blockly.DUMMY_INPUT) {
      this.procCode_ += input.fieldRow[0].getValue();
    } else if (input.type == Blockly.INPUT_VALUE) {
      // Inspect the argument editor.
      var target = input.connection.targetBlock();
      this.displayNames_.push(target.getFieldValue('TEXT'));
      this.argumentIds_.push(input.name);
      switch(target.type) {
        case 'argument_editor_boolean':
          this.procCode_ += '%b';
          this.argumentDefaults_.push('false');
          this.argumentShapes_.push('boolean');
          break;
        case 'argument_editor_number':
          this.procCode_ += '%n';
          this.argumentDefaults_.push('');
          this.argumentShapes_.push('number');
          break;
        case 'argument_editor_string_number':
          this.procCode_ += '%s';
          this.argumentDefaults_.push('');
          this.argumentShapes_.push('string');
          break;
        case 'argument_editor_array':
          this.procCode_ += '%a';
          this.argumentDefaults_.push('[]');
          this.argumentShapes_.push('array');
          break;
        case 'argument_editor_vector':
          this.procCode_ += '%a';
          this.argumentDefaults_.push('[0, 0]');
          this.argumentShapes_.push('vector');
          break;
        case 'argument_editor_object':
          this.procCode_ += '%o';
          this.argumentDefaults_.push('{}');
          this.argumentShapes_.push('object');
          break;
      }
    } else if (input.type == Blockly.NEXT_STATEMENT) {
      var target = input.connection.targetBlock();
      this.displayNames_.push(target.getFieldValue("TEXT"));
      this.argumentIds_.push(input.name);
      this.procCode_ += "%f";
      this.argumentDefaults_.push('');
      this.argumentShapes_.push('statement');
    } else {
      throw new Error(
          'Unexpected input type on a procedure mutator root: ' + input.type);
    }
  }
};

/**
 * Focus on the last argument editor or label editor on the block.
 * @private
 */
Blockly.ScratchBlocks.ProcedureUtils.focusLastEditor_ = function() {
  if (this.inputList.length > 0) {
    var newInput = this.inputList[this.inputList.length - 1];
    if (newInput.type == Blockly.DUMMY_INPUT) {
      newInput.fieldRow[0].showEditor_();
    } else if (newInput.type == Blockly.NEXT_STATEMENT) {
      // Inspect the argument editor.
      var target = newInput.connection.targetBlock();
      target.getField('TEXT').showEditor_();
    } else if (newInput.type == Blockly.INPUT_VALUE) {
      // Inspect the argument editor.
      var target = newInput.connection.targetBlock();
      target.getField('TEXT').showEditor_();
    }
  }
};

/**
 * Externally-visible function to add a label to the procedure declaration.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.addLabelExternal = function() {
  Blockly.WidgetDiv.hide(true);
  Blockly.DropDownDiv.hideWithoutAnimation();
  this.procCode_ = this.procCode_ + ' label text';
  this.updateDisplay_();
  this.focusLastEditor_();
};

/**
 * Externally-visible function to add a statement argument to the procedure
 * declaration.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.addStatementExternal = function() {
  Blockly.WidgetDiv.hide(true);
  Blockly.DropDownDiv.hideWithoutAnimation();
  this.procCode_ = this.procCode_ + ' %f';
  this.displayNames_.push('statement');
  this.argumentIds_.push("SUBSTACK" + Blockly.utils.genUid());
  this.argumentDefaults_.push('');
  this.updateDisplay_();
  this.focusLastEditor_();
};

/**
 * Externally-visible function to add a boolean argument to the procedure
 * declaration.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.addBooleanExternal = function() {
  Blockly.WidgetDiv.hide(true);
  Blockly.DropDownDiv.hideWithoutAnimation();
  this.procCode_ = this.procCode_ + ' %b';
  this.displayNames_.push('boolean');
  this.argumentIds_.push(Blockly.utils.genUid());
  this.argumentDefaults_.push('false');
  this.argumentShapes_.push('boolean');
  this.updateDisplay_();
  this.focusLastEditor_();
};

/**
 * Externally-visible function to add a string argument to the procedure
 * declaration.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.addStringExternal = function() {
  Blockly.WidgetDiv.hide(true);
  Blockly.DropDownDiv.hideWithoutAnimation();
  this.procCode_ = this.procCode_ + ' %s';
  this.displayNames_.push('text');
  this.argumentIds_.push(Blockly.utils.genUid());
  this.argumentDefaults_.push('');
  this.argumentShapes_.push('string');
  this.updateDisplay_();
  this.focusLastEditor_();
};

/**
 * Externally-visible function to add a number argument to the procedure
 * declaration.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.addNumberExternal = function() {
  Blockly.WidgetDiv.hide(true);
  Blockly.DropDownDiv.hideWithoutAnimation();
  this.procCode_ = this.procCode_ + ' %n';
  this.displayNames_.push('number');
  this.argumentIds_.push(Blockly.utils.genUid());
  this.argumentDefaults_.push('');
  this.argumentShapes_.push('number');
  this.updateDisplay_();
  this.focusLastEditor_();
};

/**
 * Externally-visible function to add an array argument to the procedure
 * declaration.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.addArrayExternal = function() {
  Blockly.WidgetDiv.hide(true);
  Blockly.DropDownDiv.hideWithoutAnimation();
  this.procCode_ = this.procCode_ + ' %a';
  this.displayNames_.push('array');
  this.argumentIds_.push(Blockly.utils.genUid());
  this.argumentDefaults_.push('[]');
  this.argumentShapes_.push('array');
  this.updateDisplay_();
  this.focusLastEditor_();
};

/**
 * Externally-visible function to add an object argument to the procedure
 * declaration.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.addObjectExternal = function() {
  Blockly.WidgetDiv.hide(true);
  Blockly.DropDownDiv.hideWithoutAnimation();
  this.procCode_ = this.procCode_ + ' %o';
  this.displayNames_.push('object');
  this.argumentIds_.push(Blockly.utils.genUid());
  this.argumentDefaults_.push('{}');
  this.argumentShapes_.push('object');
  this.updateDisplay_();
  this.focusLastEditor_();
};

/**
 * Externally-visible function to get the warp on procedure declaration.
 * @return {boolean} The value of the warp_ property.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.getWarp = function() {
  return this.warp_;
};

/**
 * Externally-visible function to set the warp on procedure declaration.
 * @param {boolean} warp The value of the warp_ property.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.setWarp = function(warp) {
  this.warp_ = warp;
};

/**
 * Externally-visible function to get the global state on procedure declaration.
 * @return {boolean} The value of the global_ property.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.getGlobal = function() {
  return this.global_;
};

/**
 * Externally-visible function to set the global state on procedure declaration.
 * @param {boolean} global The value of the global_ property.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.setGlobal = function(global) {
  this.global_ = global;
};

/**
 * @this {BlockSvg}
 * @returns {number} Value of the return_ property. See enum in constants.js
 */
Blockly.ScratchBlocks.ProcedureUtils.getReturn = function() {
  return this.return_;
};

Blockly.ScratchBlocks.ProcedureUtils.getHatDefault = function() {
  return this.return_ === Blockly.PROCEDURES_CALL_TYPE_HAT;
};

Blockly.ScratchBlocks.ProcedureUtils.setHatDefault = function(isHat) {
  Blockly.WidgetDiv.hide(true);
  this.hat_ = isHat;
  this.return_ = isHat ? Blockly.PROCEDURES_CALL_TYPE_HAT : Blockly.PROCEDURES_CALL_TYPE_STATEMENT;
  this.updateDisplay_();
};

Blockly.ScratchBlocks.ProcedureUtils.getHatAlwaysActivated = function() {
  return this.hatAlwaysActivated_;
};

Blockly.ScratchBlocks.ProcedureUtils.setHatAlwaysActivated = function(alwaysActivated) {
  this.hatAlwaysActivated_ = alwaysActivated;
};

Blockly.ScratchBlocks.ProcedureUtils.getPollutesLocals = function() {
  return this.pollutelocals_;
};
Blockly.ScratchBlocks.ProcedureUtils.setPollutesLocals = function(pollutesLocals) {
  this.pollutelocals_ = pollutesLocals;
};


/**
 * Callback to remove a field, only for the declaration block.
 * @param {Blockly.Field} field The field being removed.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.removeFieldCallback = function(field) {
  // Do not delete if there is only one input
  if (this.inputList.length === 1) {
    return;
  }
  var inputNameToRemove = null;
  for (var n = 0; n < this.inputList.length; n++) {
    var input = this.inputList[n];
    if (input.connection) {
      var target = input.connection.targetBlock();
      if (target.getField(field.name) == field) {
        inputNameToRemove = input.name;
      }
    } else {
      for (var j = 0; j < input.fieldRow.length; j++) {
        if (input.fieldRow[j] == field) {
          inputNameToRemove = input.name;
        }
      }
    }
  }
  if (inputNameToRemove) {
    Blockly.WidgetDiv.hide(true);
    Blockly.DropDownDiv.hideWithoutAnimation();
    this.removeInput(inputNameToRemove);
    this.onChangeFn();
    this.updateDisplay_();
  }
};

Blockly.ScratchBlocks.ProcedureUtils.shapeToArgumentEditorType_ = function(shape) {
  switch (shape) {
    case 'boolean': return 'argument_editor_boolean';
    case 'object': return 'argument_editor_object';
    case 'array': return 'argument_editor_array';
    case 'vector': return 'argument_editor_vector';
    default: return null;
  }
};

Blockly.ScratchBlocks.ProcedureUtils.getArgumentEditorShape_ = function(blockType) {
  switch (blockType) {
    case 'argument_editor_boolean': return 'boolean';
    case 'argument_editor_object': return 'object';
    case 'argument_editor_array': return 'array';
    case 'argument_editor_vector': return 'vector';
    default: return null;
  }
};

Blockly.ScratchBlocks.ProcedureUtils.replaceArgumentEditorShape_ = function(editorBlock, shape) {
  var replacementType = Blockly.ScratchBlocks.ProcedureUtils.shapeToArgumentEditorType_(shape);
  if (!editorBlock || !replacementType || editorBlock.type === replacementType || !editorBlock.outputConnection) {
    return;
  }
  var targetConnection = editorBlock.outputConnection.targetConnection;
  if (!targetConnection) {
    return;
  }

  var workspace = editorBlock.workspace;
  var textValue = editorBlock.getFieldValue('TEXT') || '';
  var declarationBlock = targetConnection.getSourceBlock();

  Blockly.Events.setGroup(true);
  var replacementBlock = null;
  try {
    Blockly.Events.disable();
    replacementBlock = workspace.newBlock(replacementType);
    replacementBlock.setShadow(editorBlock.isShadow());
    replacementBlock.setFieldValue(textValue, 'TEXT');

    if (!replacementBlock.isInsertionMarker()) {
      replacementBlock.initSvg();
      replacementBlock.render(false);
    }

    editorBlock.outputConnection.disconnect();
    targetConnection.connect(replacementBlock.outputConnection);
    editorBlock.dispose(false, false);
  } finally {
    Blockly.Events.enable();
    Blockly.Events.setGroup(false);
  }

  if (declarationBlock && declarationBlock.onChangeFn) {
    declarationBlock.onChangeFn();
  }
  if (declarationBlock && declarationBlock.updateDisplay_) {
    declarationBlock.updateDisplay_();
  }
};

Blockly.ScratchBlocks.ProcedureUtils.showArgumentShapeOptionsDropDown_ = function() {
  var editorBlock = this;
  var currentShape = Blockly.ScratchBlocks.ProcedureUtils.getArgumentEditorShape_(editorBlock.type);
  if (!currentShape || !editorBlock.getSvgRoot || !editorBlock.getSvgRoot()) {
    return;
  }

  var reportForeground = (Blockly.Colours && Blockly.Colours.valueReportForeground) || '#000000';
  var hasHexForeground = /^#([0-9a-f]{6})$/i.test(reportForeground);
  var reportForegroundIsLight = false;
  if (hasHexForeground) {
    var rgb = reportForeground.match(/[0-9a-f]{2}/ig).map(function(channel) {
      return parseInt(channel, 16);
    });
    var luminance = (0.2126 * rgb[0]) + (0.7152 * rgb[1]) + (0.0722 * rgb[2]);
    reportForegroundIsLight = luminance >= 128;
  }

  // Requested behavior: opposite text contrast from visual report values.
  // If report text is light (dark mode), shape-option text should be dark, and vice versa.
  var textColour = reportForegroundIsLight ? '#1f1f1f' : '#ffffff';
  var selectedBackground = reportForegroundIsLight ? '#dcecff' : '#4c97ff';
  var unselectedBackground = reportForegroundIsLight ? '#ffffff' : '#575e75';
  var borderColour = (Blockly.Colours && Blockly.Colours.valueReportBorder) || '#b0b0b0';

  Blockly.DropDownDiv.hideWithoutAnimation();
  Blockly.DropDownDiv.clearContent();
  var contentDiv = Blockly.DropDownDiv.getContentDiv();
  var container = document.createElement('div');
  container.style.display = 'flex';
  container.style.gap = '6px';
  container.style.padding = '6px';

  var options = [
    {shape: 'boolean', label: 'Boolean'},
    {shape: 'object', label: 'Object'},
    {shape: 'array', label: 'Array'},
    {shape: 'vector', label: 'Vector'}
  ];

  for (var i = 0; i < options.length; i++) {
    (function(option) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.label;
      button.style.border = '1px solid ' + borderColour;
      button.style.borderRadius = '8px';
      button.style.padding = '4px 8px';
      button.style.cursor = 'pointer';
      button.style.font = '11px sans-serif';
      button.style.color = textColour;
      button.style.background = option.shape === currentShape ? selectedBackground : unselectedBackground;
      button.addEventListener('mousedown', function(e) {
        e.preventDefault();
        e.stopPropagation();
      });
      button.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        Blockly.DropDownDiv.hideWithoutAnimation();
        Blockly.ScratchBlocks.ProcedureUtils.replaceArgumentEditorShape_(editorBlock, option.shape);
      });
      container.appendChild(button);
    })(options[i]);
  }

  contentDiv.appendChild(container);
  Blockly.DropDownDiv.setColour(Blockly.Colours.valueReportBackground, Blockly.Colours.valueReportBorder);
  
  // Calculate positioning from the block itself, but offset down to avoid overlapping the WidgetDiv text editor.
  var scale = editorBlock.workspace.scale;
  var bBox = {width: editorBlock.width, height: editorBlock.height};
  bBox.width *= scale;
  bBox.height *= scale;
  var position = editorBlock.getSvgRoot().getBoundingClientRect();
  
  var primaryX = position.left + bBox.width / 2;
  var primaryY = position.top + bBox.height;
  var secondaryX = primaryX;
  var secondaryY = position.top;
  
  // Set bounds and show using Blockly.DropDownDiv.show() directly.
  Blockly.DropDownDiv.setBoundsElement(editorBlock.workspace.getParentSvg().parentNode);
  Blockly.DropDownDiv.show(editorBlock, primaryX, primaryY, secondaryX, secondaryY);
};

/**
 * Callback to pass removeField up to the declaration block from arguments.
 * @param {Blockly.Field} field The field being removed.
 * @public
 */
Blockly.ScratchBlocks.ProcedureUtils.removeArgumentCallback_ = function(
    field) {
  if (this.parentBlock_ && this.parentBlock_.removeFieldCallback) {
    this.parentBlock_.removeFieldCallback(field);
  }
};

/**
 * Update argument reporter field values after an edit to the prototype mutation
 * using previous argument ids and names.
 * Because the argument reporters only store names and not which argument ids they
 * are linked to, it would not be safe to update all argument reporters on the workspace
 * since they may be argument reporters with the same name from a different procedure.
 * Until there is a more explicit way of identifying argument reporter blocks using ids,
 * be conservative and only update argument reporters that are used in the
 * stack below the prototype, ie the definition.
 * @param {!Array<string>} prevArgIds The previous ordering of argument ids.
 * @param {!Array<string>} prevDisplayNames The previous argument names.
 * @this Blockly.Block
 */
Blockly.ScratchBlocks.ProcedureUtils.updateArgumentReporterNames_ = function(prevArgIds, prevDisplayNames) {
  var nameChanges = [];
  var argReporters = [];
  var definitionBlock = this.getParent();
  if (!definitionBlock) return;

  // Create a list of argument reporters that are descendants of the definition stack (see above comment)
  var allBlocks = definitionBlock.getDescendants(false);
  for (var i = 0; i < allBlocks.length; i++) {
    var block = allBlocks[i];
    if ((block.type === 'argument_reporter_string_number' ||
        block.type === 'argument_reporter_boolean' ||
        block.type === 'argument_reporter_array' ||
      block.type === 'argument_reporter_vector' ||
        block.type === 'argument_reporter_object' ||
        block.type === 'argument_statement') &&
        !block.isShadow()) { // Exclude arg reporters in the prototype block, which are shadows.
      argReporters.push(block);
    }
  }

  // Create a list of "name changes", including the new name and blocks matching the old name
  // Only search over the current set of argument ids, ignore args that have been removed
  for (var i = 0, id; id = this.argumentIds_[i]; i++) {
    // Find the previous index of this argument id. Could be -1 if it is newly added.
    var prevIndex = prevArgIds.indexOf(id);
    if (prevIndex == -1) continue; // Newly added argument, no corresponding previous argument to update.
    var prevName = prevDisplayNames[prevIndex];
    if (prevName != this.displayNames_[i]) {
      nameChanges.push({
        newName: this.displayNames_[i],
        blocks: argReporters.filter(function(block) {
          return block.getFieldValue('VALUE') == prevName;
        })
      });
    }
  }

  // Finally update the blocks for each name change.
  // Do this after creating the lists to avoid cycles of renaming.
  for (var j = 0, nameChange; nameChange = nameChanges[j]; j++) {
    for (var k = 0, block; block = nameChange.blocks[k]; k++) {
      block.setFieldValue(nameChange.newName, 'VALUE');
    }
  }
};

Blockly.Blocks['procedures_definition'] = {
  /**
   * Block for defining a procedure with no return value.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.PROCEDURES_DEFINITION,
      "args0": [
        {
          "type": "input_statement",
          "name": "custom_block"
        }
      ],
      "extensions": ["colours_more", "shape_hat", "procedure_def_contextmenu"]
    });
    this.return_ = Blockly.PROCEDURES_CALL_TYPE_STATEMENT;
    this.hat_ = false;
    this.customColour_ = "colours_more";
  },
  getProcCode: Blockly.ScratchBlocks.ProcedureUtils.getProcCode
};

Blockly.Blocks['procedures_call'] = {
  /**
   * Block for calling a procedure with no return value.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "extensions": ["colours_more", "procedure_call_contextmenu"]
    });
    this.procCode_ = '';
    this.argumentIds_ = [];
    this.argumentShapes_ = [];
    this.warp_ = false;
    this.global_ = false;
    this.return_ = Blockly.PROCEDURES_CALL_TYPE_STATEMENT;
    this.hat_ = false;
    this.customColour_ = "colours_more";
  },
  // Shared.
  getProcCode: Blockly.ScratchBlocks.ProcedureUtils.getProcCode,
  removeAllInputs_: Blockly.ScratchBlocks.ProcedureUtils.removeAllInputs_,
  disconnectOldBlocks_: Blockly.ScratchBlocks.ProcedureUtils.disconnectOldBlocks_,
  deleteShadows_: Blockly.ScratchBlocks.ProcedureUtils.deleteShadows_,
  createAllInputs_: Blockly.ScratchBlocks.ProcedureUtils.createAllInputs_,
  updateDisplay_: Blockly.ScratchBlocks.ProcedureUtils.updateDisplay_,
  getReturn: Blockly.ScratchBlocks.ProcedureUtils.getReturn,

  // Exist on all three blocks, but have different implementations.
  mutationToDom: Blockly.ScratchBlocks.ProcedureUtils.callerMutationToDom,
  domToMutation: Blockly.ScratchBlocks.ProcedureUtils.callerDomToMutation,
  populateArgument_: Blockly.ScratchBlocks.ProcedureUtils.populateArgumentOnCaller_,
  addProcedureLabel_: Blockly.ScratchBlocks.ProcedureUtils.addLabelField_,

  // Only exists on the external caller.
  attachShadow_: Blockly.ScratchBlocks.ProcedureUtils.attachShadow_,
  buildShadowDom_: Blockly.ScratchBlocks.ProcedureUtils.buildShadowDom_
};

Blockly.Blocks['procedures_prototype'] = {
  /**
   * Block for calling a procedure with no return value, for rendering inside
   * define block.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "extensions": ["colours_more", "shape_statement"]
    });

    /* Data known about the procedure. */
    this.procCode_ = '';
    this.displayNames_ = [];
    this.argumentIds_ = [];
    this.argumentShapes_ = [];
    this.argumentDefaults_ = [];
    this.warp_ = false;
    this.global_ = false;
    this.hat_ = false; // Does this procedure default to a hat in the flyout?
    this.hatAlwaysActivated_ = true;
    this.customColour_ = "colours_more";
  },
  // Shared.
  getProcCode: Blockly.ScratchBlocks.ProcedureUtils.getProcCode,
  removeAllInputs_: Blockly.ScratchBlocks.ProcedureUtils.removeAllInputs_,
  disconnectOldBlocks_: Blockly.ScratchBlocks.ProcedureUtils.disconnectOldBlocks_,
  deleteShadows_: Blockly.ScratchBlocks.ProcedureUtils.deleteShadows_,
  createAllInputs_: Blockly.ScratchBlocks.ProcedureUtils.createAllInputs_,
  updateDisplay_: Blockly.ScratchBlocks.ProcedureUtils.updateDisplay_,

  // Exist on all three blocks, but have different implementations.
  mutationToDom: Blockly.ScratchBlocks.ProcedureUtils.definitionMutationToDom,
  domToMutation: Blockly.ScratchBlocks.ProcedureUtils.definitionDomToMutation,
  populateArgument_: Blockly.ScratchBlocks.ProcedureUtils.populateArgumentOnPrototype_,
  addProcedureLabel_: Blockly.ScratchBlocks.ProcedureUtils.addLabelField_,

  // Only exists on procedures_prototype.
  createArgumentReporter_: Blockly.ScratchBlocks.ProcedureUtils.createArgumentReporter_,
  updateArgumentReporterNames_: Blockly.ScratchBlocks.ProcedureUtils.updateArgumentReporterNames_
};

Blockly.Blocks['procedures_declaration'] = {
  /**
   * The root block in the procedure declaration editor.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "extensions": ["colours_more", "shape_statement"]
    });
    /* Data known about the procedure. */
    this.procCode_ = '';
    this.displayNames_ = [];
    this.argumentIds_ = [];
    this.argumentShapes_ = [];
    this.argumentDefaults_ = [];
    this.warp_ = false;
    this.global_ = false;
    this.return_ = Blockly.PROCEDURES_CALL_TYPE_STATEMENT;
    this.hat_ = false;
    this.hatAlwaysActivated_ = true;
    this.customColour_ = "colours_more";
  },
  // Shared.
  getProcCode: Blockly.ScratchBlocks.ProcedureUtils.getProcCode,
  removeAllInputs_: Blockly.ScratchBlocks.ProcedureUtils.removeAllInputs_,
  disconnectOldBlocks_: Blockly.ScratchBlocks.ProcedureUtils.disconnectOldBlocks_,
  deleteShadows_: Blockly.ScratchBlocks.ProcedureUtils.deleteShadows_,
  createAllInputs_: Blockly.ScratchBlocks.ProcedureUtils.createAllInputs_,
  updateDisplay_: Blockly.ScratchBlocks.ProcedureUtils.updateDisplay_,

  // Exist on all three blocks, but have different implementations.
  mutationToDom: Blockly.ScratchBlocks.ProcedureUtils.definitionMutationToDom,
  domToMutation: Blockly.ScratchBlocks.ProcedureUtils.definitionDomToMutation,
  populateArgument_: Blockly.ScratchBlocks.ProcedureUtils.populateArgumentOnDeclaration_,
  addProcedureLabel_: Blockly.ScratchBlocks.ProcedureUtils.addLabelEditor_,

  // Exist on declaration and arguments editors, with different implementations.
  removeFieldCallback: Blockly.ScratchBlocks.ProcedureUtils.removeFieldCallback,

  // Only exist on procedures_declaration.
  createArgumentEditor_: Blockly.ScratchBlocks.ProcedureUtils.createArgumentEditor_,
  focusLastEditor_: Blockly.ScratchBlocks.ProcedureUtils.focusLastEditor_,
  getWarp: Blockly.ScratchBlocks.ProcedureUtils.getWarp,
  setWarp: Blockly.ScratchBlocks.ProcedureUtils.setWarp,
  getGlobal: Blockly.ScratchBlocks.ProcedureUtils.getGlobal,
  setGlobal: Blockly.ScratchBlocks.ProcedureUtils.setGlobal,
  getHatDefault: Blockly.ScratchBlocks.ProcedureUtils.getHatDefault,
  setHatDefault: Blockly.ScratchBlocks.ProcedureUtils.setHatDefault,
  getHatAlwaysActivated: Blockly.ScratchBlocks.ProcedureUtils.getHatAlwaysActivated,
  setHatAlwaysActivated: Blockly.ScratchBlocks.ProcedureUtils.setHatAlwaysActivated,
  getPollutesLocals: Blockly.ScratchBlocks.ProcedureUtils.getPollutesLocals,
  setPollutesLocals: Blockly.ScratchBlocks.ProcedureUtils.setPollutesLocals,
  addLabelExternal: Blockly.ScratchBlocks.ProcedureUtils.addLabelExternal,
  addStatementExternal: Blockly.ScratchBlocks.ProcedureUtils.addStatementExternal,
  addBooleanExternal: Blockly.ScratchBlocks.ProcedureUtils.addBooleanExternal,
  addStringExternal: Blockly.ScratchBlocks.ProcedureUtils.addStringExternal,
  addNumberExternal: Blockly.ScratchBlocks.ProcedureUtils.addNumberExternal,
  addArrayExternal: Blockly.ScratchBlocks.ProcedureUtils.addArrayExternal,
  addObjectExternal: Blockly.ScratchBlocks.ProcedureUtils.addObjectExternal,
  onChangeFn: Blockly.ScratchBlocks.ProcedureUtils.updateDeclarationProcCode_
};

Blockly.Blocks['argument_statement'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_label_serializable",
          "name": "VALUE",
          "text": ""
        }
      ],
      "extensions": ["colours_more", "shape_statement"]
    });
  }
};

Blockly.Blocks['argument_reporter_boolean'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_label_serializable",
          "name": "VALUE",
          "text": ""
        }
      ],
      "extensions": ["colours_more", "output_boolean"]
    });
  },
  mutationToDom: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterMutationToDom,
  domToMutation: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterDomToMutation
};

Blockly.Blocks['argument_reporter_string_number'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_label_serializable",
          "name": "VALUE",
          "text": ""
        }
      ],
      "extensions": ["colours_more", "output_number", "output_string"]
    });
  },
  mutationToDom: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterMutationToDom,
  domToMutation: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterDomToMutation
};

Blockly.Blocks['argument_reporter_array'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_label_serializable",
          "name": "VALUE",
          "text": ""
        }
      ],
      "extensions": ["colours_more", "output_array"]
    });
  },
  mutationToDom: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterMutationToDom,
  domToMutation: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterDomToMutation
};

Blockly.Blocks['argument_reporter_vector'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_label_serializable",
          "name": "VALUE",
          "text": ""
        }
      ],
      "extensions": ["colours_more"]
    });
    this.setOutput(true, 'Array');
    this.setOutputShape(Blockly.OUTPUT_SHAPE_VECTOR);
  },
  mutationToDom: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterMutationToDom,
  domToMutation: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterDomToMutation
};

Blockly.Blocks['argument_reporter_object'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_label_serializable",
          "name": "VALUE",
          "text": ""
        }
      ],
      "extensions": ["colours_more", "output_object"]
    });
  },
  mutationToDom: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterMutationToDom,
  domToMutation: Blockly.ScratchBlocks.ProcedureUtils.argumentReporterDomToMutation
};

Blockly.Blocks['argument_editor_statement'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_input_removable",
          "name": "TEXT",
          "text": "foo"
        }
      ],
      "extensions": ["colours_more", "shape_statement"]
    });
  },
  // Exist on declaration and arguments editors, with different implementations.
  removeFieldCallback: Blockly.ScratchBlocks.ProcedureUtils.removeArgumentCallback_
};

Blockly.Blocks['argument_editor_boolean'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_input_removable",
          "name": "TEXT",
          "text": "foo"
        }
      ],
      "colour": Blockly.Colours.textField,
      "colourSecondary": Blockly.Colours.textField,
      "colourTertiary": Blockly.Colours.textField,
      "colourQuaternary": Blockly.Colours.textField,
      "extensions": ["output_boolean"]
    });
  },
  // Exist on declaration and arguments editors, with different implementations.
  removeFieldCallback: Blockly.ScratchBlocks.ProcedureUtils.removeArgumentCallback_,
  showShapeOptionsDropDown_: Blockly.ScratchBlocks.ProcedureUtils.showArgumentShapeOptionsDropDown_
};

Blockly.Blocks['argument_editor_string_number'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_input_removable",
          "name": "TEXT",
          "text": "foo"
        }
      ],
      "colour": Blockly.Colours.textField,
      "colourSecondary": Blockly.Colours.textField,
      "colourTertiary": Blockly.Colours.textField,
      "colourQuaternary": Blockly.Colours.textField,
      "extensions": ["output_number", "output_string"]
    });
  },
  // Exist on declaration and arguments editors, with different implementations.
  removeFieldCallback: Blockly.ScratchBlocks.ProcedureUtils.removeArgumentCallback_
};

Blockly.Blocks['argument_editor_number'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_input_removable",
          "name": "TEXT",
          "text": "foo"
        }
      ],
      "colour": Blockly.Colours.textField,
      "colourSecondary": Blockly.Colours.textField,
      "colourTertiary": Blockly.Colours.textField,
      "colourQuaternary": Blockly.Colours.textField,
      "extensions": ["output_number"]
    });
  },
  // Exist on declaration and arguments editors, with different implementations.
  removeFieldCallback: Blockly.ScratchBlocks.ProcedureUtils.removeArgumentCallback_
};

Blockly.Blocks['argument_editor_array'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_input_removable",
          "name": "TEXT",
          "text": "foo"
        }
      ],
      "colour": Blockly.Colours.textField,
      "colourSecondary": Blockly.Colours.textField,
      "colourTertiary": Blockly.Colours.textField,
      "colourQuaternary": Blockly.Colours.textField,
      "extensions": ["output_array"]
    });
  },
  // Exist on declaration and arguments editors, with different implementations.
  removeFieldCallback: Blockly.ScratchBlocks.ProcedureUtils.removeArgumentCallback_,
  showShapeOptionsDropDown_: Blockly.ScratchBlocks.ProcedureUtils.showArgumentShapeOptionsDropDown_
};

Blockly.Blocks['argument_editor_object'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_input_removable",
          "name": "TEXT",
          "text": "foo"
        }
      ],
      "colour": Blockly.Colours.textField,
      "colourSecondary": Blockly.Colours.textField,
      "colourTertiary": Blockly.Colours.textField,
      "colourQuaternary": Blockly.Colours.textField,
      "extensions": ["output_object"]
    });
  },
  // Exist on declaration and arguments editors, with different implementations.
  removeFieldCallback: Blockly.ScratchBlocks.ProcedureUtils.removeArgumentCallback_,
  showShapeOptionsDropDown_: Blockly.ScratchBlocks.ProcedureUtils.showArgumentShapeOptionsDropDown_
};

Blockly.Blocks['argument_editor_vector'] = {
  init: function() {
    this.jsonInit({ "message0": " %1",
      "args0": [
        {
          "type": "field_input_removable",
          "name": "TEXT",
          "text": "foo"
        }
      ],
      "colour": Blockly.Colours.textField,
      "colourSecondary": Blockly.Colours.textField,
      "colourTertiary": Blockly.Colours.textField,
      "colourQuaternary": Blockly.Colours.textField,
      "extensions": []
    });
    this.setOutput(true, 'Array');
    this.setOutputShape(Blockly.OUTPUT_SHAPE_VECTOR);
  },
  removeFieldCallback: Blockly.ScratchBlocks.ProcedureUtils.removeArgumentCallback_,
  showShapeOptionsDropDown_: Blockly.ScratchBlocks.ProcedureUtils.showArgumentShapeOptionsDropDown_
};

Blockly.Blocks['procedures_return'] = {
  /**
   * Point towards drop-down menu.
   * @this Blockly.Block
  */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.PROCEDURES_RETURN,
      "args0": [
        {
          "type": "input_value",
          "name": "VALUE"
        }
      ],
      "extensions": ["colours_more", "shape_end"]
    });
    this.workspace.enableProcedureReturns();
  }
};

Blockly.Blocks['procedures_set_parameter'] = {
  /**
   * Point towards drop-down menu.
   * @this Blockly.Block
  */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.PROCEDURES_SET_PARAMETER,
      "args0": [
        {
          "type": "input_value",
          "name": "PARAM"
        },
        {
          "type": "input_value",
          "name": "VALUE"
        }
      ],
      "extensions": ["colours_more", "shape_statement"]
    });
  }
};
