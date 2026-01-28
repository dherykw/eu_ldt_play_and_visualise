// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */

import VoiceRecognitionManager from '../../../../../src/xr/core/interaction/VoiceRecognitionManager';

interface MockRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: unknown) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onend: (() => void) | null;
  start: jest.Mock;
  stop: jest.Mock;
}

describe('VoiceRecognitionManager', () => {
  let manager: VoiceRecognitionManager;
  let mockSpeechRecognition: jest.Mock;
  let recognitionInstance: MockRecognitionInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    recognitionInstance = {
      continuous: false,
      interimResults: false,
      lang: '',
      onstart: null,
      onresult: null,
      onerror: null,
      onend: null,
      start: jest.fn(),
      stop: jest.fn(),
    };

    mockSpeechRecognition = jest.fn(() => recognitionInstance);

    (window as unknown as { SpeechRecognition: jest.Mock }).SpeechRecognition =
      mockSpeechRecognition;
    (window as unknown as { webkitSpeechRecognition: undefined }).webkitSpeechRecognition =
      undefined;

    manager = new VoiceRecognitionManager();
  });

  afterEach(() => {
    jest.useRealTimers();
    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
    delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
  });

  describe('constructor e inicialización', () => {
    it('should initialize with SpeechRecognition API', () => {
      expect(mockSpeechRecognition).toHaveBeenCalled();
      expect(recognitionInstance.continuous).toBe(true);
      expect(recognitionInstance.interimResults).toBe(true);
      expect(recognitionInstance.lang).toBe('en-US');
    });

    it('should initialize with webkitSpeechRecognition if SpeechRecognition is not available', () => {
      delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
      const mockWebkitRecognition = jest.fn(() => recognitionInstance);
      (window as unknown as { webkitSpeechRecognition: jest.Mock }).webkitSpeechRecognition =
        mockWebkitRecognition;

      new VoiceRecognitionManager();

      expect(mockWebkitRecognition).toHaveBeenCalled();
    });

    it('should not initialize recognition when API is not supported', () => {
      delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
      delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;

      new VoiceRecognitionManager();
    });

    it('should have onCommandDetected as null initially', () => {
      expect(manager.onCommandDetected).toBeNull();
    });
  });

  describe('isSupported', () => {
    it('should return true when SpeechRecognition is available', () => {
      expect(manager.isSupported()).toBe(true);
    });

    it('should return true when webkitSpeechRecognition is available', () => {
      delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
      (window as unknown as { webkitSpeechRecognition: jest.Mock }).webkitSpeechRecognition =
        mockSpeechRecognition;

      const newManager = new VoiceRecognitionManager();

      expect(newManager.isSupported()).toBe(true);
    });

    it('should return false when no SpeechRecognition API is available', () => {
      delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
      delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;

      const newManager = new VoiceRecognitionManager();

      expect(newManager.isSupported()).toBe(false);
    });
  });

  describe('start', () => {
    it('should start recognition when not already listening', () => {
      manager.start();

      expect(recognitionInstance.start).toHaveBeenCalled();
    });

    it('should not start recognition when already listening', () => {
      recognitionInstance.onstart!();
      manager.start();

      recognitionInstance.start.mockClear();

      manager.start();

      expect(recognitionInstance.start).not.toHaveBeenCalled();
    });

    it('should not start when recognition is not supported', () => {
      delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
      delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
      const newManager = new VoiceRecognitionManager();

      newManager.start();

      expect(newManager.getIsListening()).toBe(false);
    });

    it('should handle start errors gracefully', () => {
      recognitionInstance.start.mockImplementation(() => {
        throw new Error('Start error');
      });

      expect(() => manager.start()).not.toThrow();
      expect(manager.getIsListening()).toBe(false);
    });
  });

  describe('stop', () => {
    it('should stop recognition when listening', () => {
      manager.start();
      recognitionInstance.onstart!();

      manager.stop();

      expect(recognitionInstance.stop).toHaveBeenCalled();
    });

    it('should not stop when not listening', () => {
      manager.stop();

      expect(recognitionInstance.stop).not.toHaveBeenCalled();
    });

    it('should handle stop errors gracefully', () => {
      manager.start();
      recognitionInstance.onstart!();

      recognitionInstance.stop.mockImplementation(() => {
        throw new Error('Stop error');
      });

      expect(() => manager.stop()).not.toThrow();
    });
  });

  describe('getIsListening', () => {
    it('should return false initially', () => {
      expect(manager.getIsListening()).toBe(false);
    });

    it('should return true after starting', () => {
      manager.start();
      recognitionInstance.onstart!();

      expect(manager.getIsListening()).toBe(true);
    });

    it('should return false after stopping', () => {
      manager.start();
      recognitionInstance.onstart!();
      manager.stop();
      recognitionInstance.onend!();

      expect(manager.getIsListening()).toBe(false);
    });
  });

  describe('processCommand - parseCommand', () => {
    beforeEach(() => {
      manager.onCommandDetected = jest.fn();
      manager.start();
      recognitionInstance.onstart!();
    });

    it('should detect teleport command', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'teleport to location', confidence: 0.9 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith(
        'teleport',
        0.9,
        'teleport to location',
      );
    });

    it('should detect select command', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'select this building', confidence: 0.85 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith(
        'select',
        0.85,
        'select this building',
      );
    });

    it('should detect info command', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'show info', confidence: 0.92 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('info', 0.92, 'show info');
    });

    it('should detect help command', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'help me', confidence: 0.88 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('help', 0.88, 'help me');
    });

    it('should detect turn-left command', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'turn left', confidence: 0.95 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('turn-left', 0.95, 'turn left');
    });

    it('should detect turn-right command', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'rotate right', confidence: 0.93 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('turn-right', 0.93, 'rotate right');
    });

    it('should detect unknown command for unrecognized speech', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'random words here', confidence: 0.7 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('unknown', 0.7, 'random words here');
    });

    it('should handle commands with variations - tp for teleport', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'tp here', confidence: 0.9 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('teleport', 0.9, 'tp here');
    });

    it('should handle commands with variations - look left', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'look left', confidence: 0.91 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('turn-left', 0.91, 'look left');
    });

    it('should process only final results', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'interim text', confidence: 0.5 },
            isFinal: false,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).not.toHaveBeenCalled();
    });

    it('should handle multiple results and concatenate final transcripts', () => {
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'show', confidence: 0.8 },
            isFinal: true,
          },
          {
            0: { transcript: 'info', confidence: 0.9 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('info', 0.9, 'show info');
    });
  });

  describe('getLastCommand', () => {
    it('should return null initially', () => {
      expect(manager.getLastCommand()).toBeNull();
    });

    it('should return last processed command', () => {
      manager.onCommandDetected = jest.fn();
      manager.start();
      recognitionInstance.onstart!();

      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'help', confidence: 0.88 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      const lastCommand = manager.getLastCommand();

      expect(lastCommand).not.toBeNull();
      expect(lastCommand?.command).toBe('help');
      expect(lastCommand?.confidence).toBe(0.88);
      expect(lastCommand?.timestamp).toBeGreaterThan(0);
    });
  });

  describe('auto-restart behavior', () => {
    it('should restart recognition after onend if shouldBeListening is true', () => {
      manager.start();
      recognitionInstance.start.mockClear();

      recognitionInstance.onend!();

      expect(recognitionInstance.start).toHaveBeenCalled();
    });

    it('should not restart recognition after onend if stopped manually', () => {
      manager.start();
      recognitionInstance.onstart!();

      recognitionInstance.start.mockClear();

      manager.stop();

      recognitionInstance.onend!();

      expect(recognitionInstance.start).not.toHaveBeenCalled();
    });

    it('should handle restart errors gracefully', () => {
      manager.start();
      recognitionInstance.start.mockImplementation(() => {
        throw new Error('Restart error');
      });

      expect(() => recognitionInstance.onend!()).not.toThrow();
    });
  });

  describe('error handling', () => {
    it('should log errors to console', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      manager.start();
      recognitionInstance.onstart!();

      const mockError = { error: 'no-speech' };
      recognitionInstance.onerror!(mockError);

      expect(consoleErrorSpy).toHaveBeenCalledWith('Voice recognition error:', 'no-speech');

      consoleErrorSpy.mockRestore();
    });

    it('should handle various error types', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      manager.start();

      const errorTypes = ['no-speech', 'audio-capture', 'network', 'not-allowed', 'aborted'];

      errorTypes.forEach((errorType) => {
        recognitionInstance.onerror!({ error: errorType });
      });

      expect(consoleErrorSpy).toHaveBeenCalledTimes(errorTypes.length);

      consoleErrorSpy.mockRestore();
    });
  });

  describe('case sensitivity', () => {
    it('should handle uppercase commands', () => {
      manager.onCommandDetected = jest.fn();
      manager.start();
      recognitionInstance.onstart!();

      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'TELEPORT HERE', confidence: 0.9 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('teleport', 0.9, 'teleport here');
    });

    it('should handle mixed case commands', () => {
      manager.onCommandDetected = jest.fn();
      manager.start();
      recognitionInstance.onstart!();

      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'SeLeCt ThIs', confidence: 0.85 },
            isFinal: true,
          },
        ],
      };

      recognitionInstance.onresult!(mockEvent);

      expect(manager.onCommandDetected).toHaveBeenCalledWith('select', 0.85, 'select this');
    });
  });
});
