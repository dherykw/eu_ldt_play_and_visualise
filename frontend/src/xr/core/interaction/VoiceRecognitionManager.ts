/* eslint-disable */

interface VoiceCommand {
  command: string;
  confidence: number;
  timestamp: number;
}

export type VoiceCommandType =
  | 'teleport'
  | 'select'
  | 'info'
  | 'help'
  | 'turn-left'
  | 'turn-right'
  | 'unknown';

export default class VoiceRecognitionManager {
  private recognition: any = null;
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

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';

    this.recognition.onstart = () => {
      this.isListening = true;
      console.log('[VoiceRecognition] Listening...');
    };

    this.recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';
      let confidence = 0;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        confidence = event.results[i][0].confidence;

        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        this.transcript = finalTranscript.toLowerCase().trim();
        this.processCommand(this.transcript, confidence);
      }
    };

    this.recognition.onerror = (event: any) => {
      console.warn('[VoiceRecognition] Error:', event.error);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      console.log('[VoiceRecognition] Stopped listening');

      // Auto-restart if we should be listening (continuous mode workaround for XR)
      if (this.shouldBeListening) {
        console.log('[VoiceRecognition] Restarting...');
        try {
          this.recognition.start();
        } catch (e) {
          console.warn('[VoiceRecognition] Failed to restart:', e);
        }
      }
    };
  }

  public start(): void {
    if (!this.recognition) {
      console.warn('[VoiceRecognition] Recognition not initialized');
      return;
    }
    if (this.isListening) {
      console.warn('[VoiceRecognition] Already listening');
      return;
    }

    this.shouldBeListening = true;
    try {
      this.recognition.start();
    } catch (error) {
      console.error('[VoiceRecognition] Failed to start:', error);
      this.shouldBeListening = false;
    }
  }

  public stop(): void {
    if (!this.recognition || !this.isListening) return;
    this.shouldBeListening = false;
    try {
      this.recognition.stop();
    } catch (error) {
      console.error('[VoiceRecognition] Failed to stop:', error);
    }
  }

  public isSupported(): boolean {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const supported = !!SpeechRecognition;
    if (!supported) {
      console.warn('[VoiceRecognition] SpeechRecognition not available');
    }
    return supported;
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

    console.log(
      `[VoiceRecognition] Command: "${command}" (confidence: ${(confidence * 100).toFixed(0)}%, transcript: "${transcript}")`,
    );

    if (this.onCommandDetected) {
      this.onCommandDetected(command as VoiceCommandType, confidence, transcript);
    }
  }

  private parseCommand(transcript: string): VoiceCommandType {
    // Turn left / right
    if (/(turn|rotate|look)\s+left/.test(transcript)) {
      return 'turn-left';
    }
    if (/(turn|rotate|look)\s+right/.test(transcript)) {
      return 'turn-right';
    }

    // Teleport
    if (/teleport|tp|move|go/.test(transcript)) {
      return 'teleport';
    }

    // Select
    if (/select|click|pick|choose/.test(transcript)) {
      return 'select';
    }

    // Info / Labels
    if (/info|label|show|hide|details/.test(transcript)) {
      return 'info';
    }

    // Help
    if (/help|commands|what can i say/.test(transcript)) {
      return 'help';
    }

    return 'unknown';
  }
}
