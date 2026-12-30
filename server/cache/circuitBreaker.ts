import { PROVIDER_CONFIG } from '../config/providers';

interface CircuitState {
  failures: number;
  openedUntilMs: number;
  lastError: string | null;
  lastSuccessAt: string | null;
}

export class SimpleCircuitBreaker {
  private readonly state: CircuitState = { failures: 0, openedUntilMs: 0, lastError: null, lastSuccessAt: null };
  constructor(private readonly threshold = PROVIDER_CONFIG.omegatech.circuitBreakerThreshold, private readonly cooldownMs = PROVIDER_CONFIG.omegatech.circuitBreakerCooldownMs) {}
  isOpen(): boolean { return Date.now() < this.state.openedUntilMs; }
  recordSuccess(): void { this.state.failures = 0; this.state.openedUntilMs = 0; this.state.lastError = null; this.state.lastSuccessAt = new Date().toISOString(); }
  recordFailure(message: string): void { this.state.failures += 1; this.state.lastError = message.slice(0, 160); if (this.state.failures >= this.threshold) this.state.openedUntilMs = Date.now() + this.cooldownMs; }
  snapshot() { return { open: this.isOpen(), failures: this.state.failures, lastError: this.state.lastError, lastSuccessAt: this.state.lastSuccessAt }; }
}
