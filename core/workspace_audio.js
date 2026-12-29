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
 * @fileoverview Object in charge of loading, storing, and playing audio for a
 *     workspace.
 * @author fenichel@google.com (Rachel Fenichel)
 */

import Blockly from './blockly_namespace.js';

/**
 * Class for loading, storing, and playing audio for a workspace.
 * @param {Blockly.WorkspaceSvg} parentWorkspace The parent of the workspace
 *     this audio object belongs to, or null.
 * @constructor
 */
Blockly.WorkspaceAudio = function(parentWorkspace) {

  /**
   * The parent of the workspace this object belongs to, or null.  May be
   * checked for sounds that this object can't find.
   * @type {Blockly.WorkspaceSvg}
   * @private
   */
  this.parentWorkspace_ = parentWorkspace;

  /**
   * Database of pre-loaded sounds.
   * @private
   * @const
   */
  this.SOUNDS_ = Object.create(null);
  this.context_ = null;
  this.buffers_ = Object.create(null);
};

/**
 * Time that the last sound was played.
 * @type {Date}
 * @private
 */
Blockly.WorkspaceAudio.prototype.lastSound_ = null;

/**
 * Dispose of this audio manager.
 * @package
 */
Blockly.WorkspaceAudio.prototype.dispose = function() {
  if (this.context_) this.context_.close();
  this.context_ = null;
  this.buffers_ = null;
  this.parentWorkspace_ = null;
  this.SOUNDS_ = null;
};

/**
 * Load an audio file.  Cache it, ready for instantaneous playing.
 * @param {!Array.<string>} filenames List of file types in decreasing order of
 *   preference (i.e. increasing size).  E.g. ['media/go.mp3', 'media/go.wav']
 *   Filenames include path from Blockly's root.  File extensions matter.
 * @param {string} name Name of sound.
 * @package
 */
Blockly.WorkspaceAudio.prototype.load = function(filenames, name) {
  if (!filenames.length) {
    return;
  }
  try {
    var audioTest = new window['Audio']();
  } catch (e) {
    // No browser support for Audio.
    // IE can throw an error even if the Audio object exists.
    return;
  }
  var sound;
  for (var i = 0; i < filenames.length; i++) {
    var filename = filenames[i];
    var ext = filename.match(/\.(\w+)$/);
    if (ext && audioTest.canPlayType('audio/' + ext[1])) {
      if (this.SOUNDS_[name] &&
          this.SOUNDS_[name].getAttribute('src') === filename) return;
      // Found an audio format we can play.
      sound = new window['Audio'](filename);
      break;
    }
  }
  if (sound && sound.play) {
    this.SOUNDS_[name] = sound;
    delete this.buffers_[name];
    if (window.AudioContext) {
      try {
        if (!this.context_) this.context_ = new AudioContext({latencyHint: 'interactive'});
      } catch (error) {
        console.warn('Workspace audio using media element playback:', error);
        return;
      }
      const context = this.context_;
      fetch(sound.src)
        .then(response => {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.arrayBuffer();
        })
        .then(bytes => context.decodeAudioData(bytes))
        .then(buffer => {
          if (this.SOUNDS_ && this.SOUNDS_[name] === sound) this.buffers_[name] = buffer;
        })
        .catch(error => {
          if (this.context_) console.warn('Could not buffer workspace sound ' + name, error);
        });
    }
  }
};

/**
 * Preload all the audio files so that they play quickly when asked for.
 * @package
 */
Blockly.WorkspaceAudio.prototype.preload = function() {
  if (this.context_ && this.context_.state === 'suspended') {
    this.context_.resume().catch(error => console.warn('Could not resume workspace audio', error));
  }
};

/**
 * Play a named sound at specified volume.  If volume is not specified,
 * use full volume (1).
 * @param {string} name Name of sound.
 * @param {number=} opt_volume Volume of sound (0-1).
 * @param {boolean=} opt_bypassSoundLimit True to ignore SOUND_LIMIT throttle.
 */
Blockly.WorkspaceAudio.prototype.play = function(name, opt_volume,
  opt_bypassSoundLimit) {
  if (!Blockly.WORKSPACE_SOUNDS_ENABLED) {
    return;
  }

  var sound = this.SOUNDS_[name];
  if (sound) {
    // Don't play one sound on top of another.
    var now = new Date;
    if (!opt_bypassSoundLimit && this.lastSound_ != null &&
        now - this.lastSound_ < Blockly.SOUND_LIMIT) {
      return;
    }
    // A preview or pickup must not swallow the click/delete that follows it.
    if (!opt_bypassSoundLimit) this.lastSound_ = now;
    var volume = opt_volume === undefined ? 1 : opt_volume;
    if (this.buffers_[name] && this.context_.state === 'running') {
      var source = this.context_.createBufferSource();
      var gain = this.context_.createGain();
      source.buffer = this.buffers_[name];
      gain.gain.value = volume;
      source.connect(gain);
      gain.connect(this.context_.destination);
      source.onended = () => gain.disconnect();
      source.start();
      return;
    }
    // Always play from the beginning.
    try {
      sound.currentTime = 0;
    } catch (e) {
      // Some browsers disallow currentTime updates before metadata is ready.
    }
    sound.volume = volume;
    sound.play();
  } else if (this.parentWorkspace_) {
    // Maybe a workspace on a lower level knows about this sound.
    this.parentWorkspace_.getAudioManager().play(name, opt_volume,
        opt_bypassSoundLimit);
  }
};
