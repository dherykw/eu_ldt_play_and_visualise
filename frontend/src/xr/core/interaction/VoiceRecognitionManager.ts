// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

interface VoiceCommand {
  command: string;
  confidence: number;
  timestamp: number;
}

type SpeechRecognitionResultItem = {
  transcript: string;
  confidence: number;
};

type SpeechRecognitionResult = {
  0: SpeechRecognitionResultItem;
  isFinal: boolean;
  length: number;
};

type SpeechRecognitionResultList = ArrayLike<SpeechRecognitionResult>;

type SpeechRecognitionEvent = {
  resultIndex: number;
  results: SpeechRecognitionResultList;
};

type SpeechRecognitionErrorEvent = {
  error: string;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechRecognitionWindow = {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

export type VoiceCommandType =
  | 'teleport'
  | 'select'
  | 'info'
  | 'help'
  | 'turn-left'
  | 'turn-right'
  | 'unknown';

export default class VoiceRecognitionManager {
  private recognition: SpeechRecognitionLike | null = null;
  private isListening: boolean = false;
  private transcript: string = '';
  private lastCommand: VoiceCommand | null = null;
  private shouldBeListening: boolean = false;

  public onCommandDetected:
    | ((command: VoiceCommandType, confidence: number, transcript: string) => void)
    | null = null;

  constructor() {
    this.initializeRecognition();
  }

  private initializeRecognition(): void {
    if (!this.isSupported()) return;

    const recognitionWindow = window as unknown as SpeechRecognitionWindow;
    const SpeechRecognition =
      recognitionWindow.SpeechRecognition ?? recognitionWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';

    this.recognition.onstart = () => {
      this.isListening = true;
    };

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let confidence = 0;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        confidence = event.results[i][0].confidence;

        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        }
      }

      if (finalTranscript) {
        this.transcript = finalTranscript.toLowerCase().trim();
        this.processCommand(this.transcript, confidence);
      }
    };

    this.recognition.onerror = () => {
      this.isListening = false;
    };

    this.recognition.onend = () => {
      this.isListening = false;

      if (this.shouldBeListening) {
        try {
          const recognition = this.recognition;
          if (recognition) {
            recognition.start();
          }
        } catch {
          // ignore
        }
      }
    };
  }

  public start(): void {
    if (!this.recognition) {
      return;
    }
    if (this.isListening) {
      return;
    }

    this.shouldBeListening = true;
    try {
      this.recognition.start();
    } catch {
      this.shouldBeListening = false;
    }
  }

  public stop(): void {
    if (!this.recognition || !this.isListening) return;
    this.shouldBeListening = false;
    try {
      this.recognition.stop();
    } catch {
      // ignore
    }
  }

  public isSupported(): boolean {
    const recognitionWindow = window as unknown as SpeechRecognitionWindow;
    const SpeechRecognition =
      recognitionWindow.SpeechRecognition ?? recognitionWindow.webkitSpeechRecognition;
    return !!SpeechRecognition;
  }

  public getLastCommand(): VoiceCommand | null {
    return this.lastCommand;
  }

  public getIsListening(): boolean {
    return this.isListening;
  }

  private processCommand(transcript: string, confidence: number): void {
    const command = this.parseCommand(transcript);

    this.lastCommand = {
      command,
      confidence,
      timestamp: Date.now(),
    };

    if (this.onCommandDetected) {
      this.onCommandDetected(command, confidence, transcript);
    }
  }

  private parseCommand(transcript: string): VoiceCommandType {
    if (/(turn|rotate|look)\s+left/.test(transcript)) {
      return 'turn-left';
    }
    if (/(turn|rotate|look)\s+right/.test(transcript)) {
      return 'turn-right';
    }

    if (/teleport|tp|move|go/.test(transcript)) {
      return 'teleport';
    }

    if (/select|click|pick|choose/.test(transcript)) {
      return 'select';
    }

    if (/info|label|show|hide|details/.test(transcript)) {
      return 'info';
    }

    if (/help|commands|what can i say/.test(transcript)) {
      return 'help';
    }

    return 'unknown';
  }
}
