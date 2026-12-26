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

import Blockly from '../core/blockly_namespace.js';
import '../core/blocks.js';
import '../core/colours.js';
import '../core/constants.js';
import './vertical_extensions.js';

Blockly.Blocks.operators = Blockly.Blocks.operators || {};

Blockly.Blocks['operator_add'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_ADD,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM1"
        },
        {
          "type": "input_value",
          "name": "NUM2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_add_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          '+'
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;
    this.removeTailInputs_(removeCount, minInputs);
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeTailInputs_: Blockly.ExtenderMutation.removeTailInputs_,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_subtract'] = {
  /**
   * Block for subtracting two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_SUBTRACT,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM1"
        },
        {
          "type": "input_value",
          "name": "NUM2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_subtract_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          '-'
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;
    this.removeTailInputs_(removeCount, minInputs);
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeTailInputs_: Blockly.ExtenderMutation.removeTailInputs_,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_multiply'] = {
  /**
   * Block for multiplying two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_MULTIPLY,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM1"
        },
        {
          "type": "input_value",
          "name": "NUM2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_multiply_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          '*'
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;
    this.removeTailInputs_(removeCount, minInputs);
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeTailInputs_: Blockly.ExtenderMutation.removeTailInputs_,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_divide'] = {
  /**
   * Block for dividing two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_DIVIDE,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM1"
        },
        {
          "type": "input_value",
          "name": "NUM2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_divide_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          '/'
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;
    Blockly.ExtenderMutation.removeTailInputs_.call(this, removeCount, minInputs);
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_exponent'] = { // usb
  /**
   * Block for getting a number to the power of another number.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_EXPONENT,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM1"
        },
        {
          "type": "input_value",
          "name": "NUM2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_random'] = {
  /**
   * Block for picking a random number.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_RANDOM,
      "args0": [
        {
          "type": "input_value",
          "name": "FROM"
        },
        {
          "type": "input_value",
          "name": "TO"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_clamp'] = { // usb
  /**
   * Block for constraining a number between 2 values.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_CLAMP,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM"
        },
        {
          "type": "input_value",
          "name": "FROM"
        },
        {
          "type": "input_value",
          "name": "TO"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_lt'] = {
  /**
   * Block for less than comparator.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_LT,
      "args0": [
        {
          "type": "input_value",
          "name": "OPERAND1"
        },
        {
          "type": "input_value",
          "name": "OPERAND2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
  }
};

Blockly.Blocks['operator_lt_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          Blockly.Msg.OPERATORS_LT_EXTENDS
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;
    Blockly.ExtenderMutation.removeTailInputs_.call(this, removeCount, minInputs);
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_lt_equals'] = { // usb
  /**
   * Block for less than or equal to comparator.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_LT_EQUALS,
      "args0": [
        {
          "type": "input_value",
          "name": "OPERAND1"
        },
        {
          "type": "input_value",
          "name": "OPERAND2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
  }
};

Blockly.Blocks['operator_lt_equals_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          Blockly.Msg.OPERATORS_LT_EQUALS_EXTENDS
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;
    Blockly.ExtenderMutation.removeTailInputs_.call(this, removeCount, minInputs);
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_equals'] = {
  /**
   * Block for equals comparator.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_EQUALS,
      "args0": [
        {
          "type": "input_value",
          "name": "OPERAND1"
        },
        {
          "type": "input_value",
          "name": "OPERAND2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
  }
};

Blockly.Blocks['operator_equals_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          Blockly.Msg.OPERATORS_EQUALS_EXTENDS
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;

    for (var i = 0; i < removeCount && this.argumentIds_.length > minInputs; i++) {
      this.removeInputWithIndex_(this.argumentIds_.length);
    }
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_gt'] = {
  /**
   * Block for greater than comparator.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_GT,
      "args0": [
        {
          "type": "input_value",
          "name": "OPERAND1"
        },
        {
          "type": "input_value",
          "name": "OPERAND2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
  }
};

Blockly.Blocks['operator_gt_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          Blockly.Msg.OPERATORS_GT_EXTENDS
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;

    for (var i = 0; i < removeCount && this.argumentIds_.length > minInputs; i++) {
      this.removeInputWithIndex_(this.argumentIds_.length);
    }
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_gt_equals'] = { // usb
  /**
   * Block for greater than or equal to comparator.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_GT_EQUALS,
      "args0": [
        {
          "type": "input_value",
          "name": "OPERAND1"
        },
        {
          "type": "input_value",
          "name": "OPERAND2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
  }
};

Blockly.Blocks['operator_gt_equals_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          Blockly.Msg.OPERATORS_GT_EQUALS_EXTENDS
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'text',
          'TEXT',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;

    for (var i = 0; i < removeCount && this.argumentIds_.length > minInputs; i++) {
      this.removeInputWithIndex_(this.argumentIds_.length);
    }
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_and'] = {
  /**
   * Block for "and" boolean comparator.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_AND,
      "args0": [
        {
          "type": "input_value",
          "name": "OPERAND1",
          "check": "Boolean"
        },
        {
          "type": "input_value",
          "name": "OPERAND2",
          "check": "Boolean"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
  }
};

Blockly.Blocks['operator_and_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          null,
          null,
          'Boolean'
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          Blockly.Msg.OPERATORS_AND_EXTENDS
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          null,
          null,
          'Boolean'
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;

    for (var i = 0; i < removeCount && this.argumentIds_.length > minInputs; i++) {
      this.removeInputWithIndex_(this.argumentIds_.length);
    }
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_or'] = {
  /**
   * Block for "or" boolean comparator.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_OR,
      "args0": [
        {
          "type": "input_value",
          "name": "OPERAND1",
          "check": "Boolean"
        },
        {
          "type": "input_value",
          "name": "OPERAND2",
          "check": "Boolean"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
  }
};

Blockly.Blocks['operator_or_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          null,
          null,
          'Boolean'
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          Blockly.Msg.OPERATORS_OR_EXTENDS
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          null,
          null,
          'Boolean'
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;

    for (var i = 0; i < removeCount && this.argumentIds_.length > minInputs; i++) {
      this.removeInputWithIndex_(this.argumentIds_.length);
    }
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_xor'] = { // usb
  /**
   * Block for "xor" boolean comparator.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_XOR,
      "args0": [
        {
          "type": "input_value",
          "name": "OPERAND1",
          "check": "Boolean"
        },
        {
          "type": "input_value",
          "name": "OPERAND2",
          "check": "Boolean"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
  }
};

Blockly.Blocks['operator_xor_extends'] = {
  /**
   * Block for adding two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          null,
          null,
          'Boolean'
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.DUMMY_INPUT,
          null,
          Blockly.Msg.OPERATORS_XOR_EXTENDS
        ),
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          null,
          null,
          'Boolean'
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('DUMMY_INPUT').appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  // callback functions
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;

    for (var i = 0; i < removeCount && this.argumentIds_.length > minInputs; i++) {
      this.removeInputWithIndex_(this.argumentIds_.length);
    }
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: Blockly.ExtenderMutation.domToMutation,
  updateDisplay_: Blockly.ExtenderMutation.updateDisplay_,

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: Blockly.ExtenderMutation.removeAllInputs_,
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_not'] = {
  /**
   * Block for "not" unary boolean operator.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_NOT,
      "args0": [
        {
          "type": "input_value",
          "name": "OPERAND",
          "check": "Boolean"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_boolean"]
    });
  }
};

Blockly.Blocks['operator_mod'] = {
  /**
   * Block for mod two numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_MOD,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM1"
        },
        {
          "type": "input_value",
          "name": "NUM2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_min'] = { // usb
  /**
   * Returns the smallest value out of the 2 numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_MIN,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM1"
        },
        {
          "type": "input_value",
          "name": "NUM2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_number_array_extends'] = {
  /**
   * Shadow reporter that builds an Array of numeric inputs.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": "",
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_array"]
    });
    this.extendCount_ = 0;
    this.argumentIds_ = [];
    this.minProceedGroups_ = 1;
    this.extendDefinitions_ = {
      collapse: false,
      starts: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      proceeds: [
        Blockly.ExtenderMutation.defineNewInput(
          Blockly.VALUE_INPUT,
          'math_number',
          'NUM',
          null
        )
      ],
      ends: []
    };
    this.plusminus_ = new Blockly.FieldExtender(
      this.handlePlus_.bind(this),
      this.handleMinus_.bind(this),
      true,
      false
    );
    this.appendDummyInput('ARRAY_END')
      .appendField(this.plusminus_, 'PLUS_MINUS');

    this.insertInputsAtIndex(0, {});
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
  },
  syncParentShadowDom_: function () {
    if (!this.isShadow || !this.isShadow() || !this.outputConnection) return;
    var parentConnection = this.outputConnection.targetConnection;
    if (!parentConnection) return;
    parentConnection.setShadowDom(Blockly.Xml.blockToDom(this));
  },
  handlePlus_: function () {
    this.insertInputsAtIndex(this.argumentIds_.length + 1, {});
    this.syncParentShadowDom_();
  },
  handleMinus_: function () {
    var minInputs = (this.extendDefinitions_ && this.extendDefinitions_.starts ? this.extendDefinitions_.starts.length : 0) +
      ((this.extendDefinitions_ && this.extendDefinitions_.proceeds ? this.extendDefinitions_.proceeds.length : 0) * this.minProceedGroups_);
    var removeCount = (this.extendDefinitions_ && this.extendDefinitions_.proceeds) ? this.extendDefinitions_.proceeds.length : 1;
    if (this.argumentIds_.length <= minInputs) return;
    this.removeTailInputs_(removeCount, minInputs);
    this.syncParentShadowDom_();
  },

  mutationToDom: Blockly.ExtenderMutation.mutationToDom,
  domToMutation: function(xmlElement) {
    Blockly.ExtenderMutation.domToMutation.call(this, xmlElement);
    this.syncParentShadowDom_();
  },
  updateDisplay_: function() {
    Blockly.ExtenderMutation.updateDisplay_.call(this);
    this.syncParentShadowDom_();
  },

  customContextMenu: Blockly.ExtenderMutation.customContextMenu,
  findBlockIndex_: Blockly.ExtenderMutation.findBlockIndex_,
  getInputDefinitionsFromIndex_: Blockly.ExtenderMutation.getInputDefinitionsFromIndex_,

  insertInputWithIndex_: Blockly.ExtenderMutation.insertInputWithIndex_,
  insertInputsAtIndex: Blockly.ExtenderMutation.insertInputsAtIndex,
  removeTailInputs_: Blockly.ExtenderMutation.removeTailInputs_,
  removeInputWithIndex_: Blockly.ExtenderMutation.removeInputWithIndex_,
  disconnectOldBlocks_: Blockly.ExtenderMutation.disconnectOldBlocks_,
  removeAllInputs_: function() {
    for (var i = this.inputList.length - 1; i >= 0; --i) {
      if (this.inputList[i].name === 'ARRAY_END') continue;
      this.inputList[i].dispose();
      this.inputList.splice(i, 1);
    }
  },
  createAllInputs_: Blockly.ExtenderMutation.createAllInputs_,
  deleteShadows_: Blockly.ExtenderMutation.deleteShadows_,
};

Blockly.Blocks['operator_min_extends'] = {
  /**
   * Block for finding the smallest value in an array of numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_MIN_EXTENDS,
      "args0": [
        {
          "type": "input_value",
          "name": "ARRAY",
          "check": "Array"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_max'] = { // usb
  /**
   * Returns the biggest value of the 2 numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_MAX,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM1"
        },
        {
          "type": "input_value",
          "name": "NUM2"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_max_extends'] = {
  /**
   * Block for finding the largest value in an array of numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_MAX_EXTENDS,
      "args0": [
        {
          "type": "input_value",
          "name": "ARRAY",
          "check": "Array"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_round'] = {
  /**
   * Block for rounding a numbers.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_ROUND,
      "args0": [
        {
          "type": "input_value",
          "name": "NUM"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

Blockly.Blocks['operator_mathop'] = {
  /**
   * Block for "advanced" math ops on a number.
   * @this Blockly.Block
   */
  init: function() {
    this.jsonInit({
      "message0": Blockly.Msg.OPERATORS_MATHOP,
      "args0": [
        {
          "type": "field_dropdown",
          "name": "OPERATOR",
          "options": [
            [Blockly.Msg.OPERATORS_MATHOP_ABS, 'abs'],
            [Blockly.Msg.OPERATORS_MATHOP_FLOOR, 'floor'],
            [Blockly.Msg.OPERATORS_MATHOP_CEILING, 'ceiling'],
            [Blockly.Msg.OPERATORS_MATHOP_SQRT, 'sqrt'],
            [Blockly.Msg.OPERATORS_MATHOP_SIN, 'sin'],
            [Blockly.Msg.OPERATORS_MATHOP_COS, 'cos'],
            [Blockly.Msg.OPERATORS_MATHOP_TAN, 'tan'],
            [Blockly.Msg.OPERATORS_MATHOP_ASIN, 'asin'],
            [Blockly.Msg.OPERATORS_MATHOP_ACOS, 'acos'],
            [Blockly.Msg.OPERATORS_MATHOP_ATAN, 'atan'],
            [Blockly.Msg.OPERATORS_MATHOP_LN, 'ln'],
            [Blockly.Msg.OPERATORS_MATHOP_LOG, 'log'],
            [Blockly.Msg.OPERATORS_MATHOP_EEXP, 'e ^'],
            [Blockly.Msg.OPERATORS_MATHOP_10EXP, '10 ^']
          ]
        },
        {
          "type": "input_value",
          "name": "NUM"
        }
      ],
      "category": Blockly.Categories.operators,
      "extensions": ["colours_operators", "output_number"]
    });
  }
};

  if (Blockly.SecretTransformations) {
    Blockly.SecretTransformations.addDefaultShadow(
      'operator_gt', 'OPERAND1',
      '<shadow type="text"><field name="TEXT"></field></shadow>');
    Blockly.SecretTransformations.addDefaultShadow(
      'operator_gt', 'OPERAND2',
      '<shadow type="text"><field name="TEXT">50</field></shadow>');
    Blockly.SecretTransformations.addDefaultShadow(
      'operator_lt', 'OPERAND1',
      '<shadow type="text"><field name="TEXT"></field></shadow>');
    Blockly.SecretTransformations.addDefaultShadow(
      'operator_lt', 'OPERAND2',
      '<shadow type="text"><field name="TEXT">50</field></shadow>');
    Blockly.SecretTransformations.addDefaultShadow(
      'operator_gt_equals', 'OPERAND1',
      '<shadow type="text"><field name="TEXT"></field></shadow>');
    Blockly.SecretTransformations.addDefaultShadow(
      'operator_gt_equals', 'OPERAND2',
      '<shadow type="text"><field name="TEXT">50</field></shadow>');
    Blockly.SecretTransformations.addDefaultShadow(
      'operator_lt_equals', 'OPERAND1',
      '<shadow type="text"><field name="TEXT"></field></shadow>');
    Blockly.SecretTransformations.addDefaultShadow(
      'operator_lt_equals', 'OPERAND2',
      '<shadow type="text"><field name="TEXT">50</field></shadow>');

    Blockly.SecretTransformations.addGroup(
      ['operator_add', 'operator_subtract']);
    Blockly.SecretTransformations.addGroup(
      ['operator_add_extends', 'operator_subtract_extends']);
    Blockly.SecretTransformations.addGroup(
      ['operator_multiply', 'operator_divide']);
    Blockly.SecretTransformations.addGroup(
      ['operator_multiply_extends', 'operator_divide_extends']);
    Blockly.SecretTransformations.addGroup(
      ['operator_min', 'operator_max']);
    Blockly.SecretTransformations.addGroup(
      ['operator_min_extends', 'operator_max_extends']);
    Blockly.SecretTransformations.addGroup(
      ['operator_gt', 'operator_lt']);
    Blockly.SecretTransformations.addGroup(
      ['operator_gt_extends', 'operator_lt_extends']);
    Blockly.SecretTransformations.addGroup(
      ['operator_gt_equals', 'operator_lt_equals']);
    Blockly.SecretTransformations.addGroup(
      ['operator_gt_equals_extends', 'operator_lt_equals_extends']);
    Blockly.SecretTransformations.addGroup(
      ['operator_and', 'operator_or', 'operator_xor']);
    Blockly.SecretTransformations.addGroup(
      ['operator_and_extends', 'operator_or_extends', 'operator_xor_extends']);
  }
